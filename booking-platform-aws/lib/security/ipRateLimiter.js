/**
 * Rolling 1-Hour Per-IP Rate Limiter for Magnevents AWS EC2.
 *
 * Enforces a strict hourly ceiling per real visitor IP (default: 50 requests/hour,
 * with elevated allowlisted operator IPs e.g. 300 requests/hour)
 * across public SSR pages and interactive APIs while bounding RAM usage safely on
 * small EC2 instances (t4g.micro). Verified Googlebot/Bingbot crawlers, internal
 * loopback/container probes, and static assets are kept unrestricted.
 */

const PASSIVE_API_RE = /^\/api\/(?:analytics|campaigns\/(?:active|event)|settings\/|hero-videos|health)(?:\/|$)/i;
const INTERNAL_OR_CRON_RE = /^\/api\/(?:health|cron\/|internal\/)/i;
const STATIC_PATH_RE = /^\/(?:_next\/static\/|_next\/image|posters\/|images\/|assets\/|sitemaps\/|\.well-known\/|favicon\.ico$|site\.webmanifest$|sw\.js$|workbox-[^/]+\.js$|robots\.txt$|sitemap[^/]*\.xml(?:\.gz)?$|llms(?:-full)?\.txt$|nginx-health$)/i;

const DEFAULT_MAX_PER_HOUR = 50;
const DEFAULT_PASSIVE_PER_HOUR = 120;
const DEFAULT_ELEVATED_MAX_PER_HOUR = 300;
const DEFAULT_ELEVATED_IPS = ['49.43.163.196', '2001:4860:7:805::8a'];
const DEFAULT_WINDOW_SEC = 3600;
const MAX_TRACKED_KEYS = 25000;

function readPositiveInt(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function normalizeIpv6Address(ip) {
  if (!ip.includes(':')) return ip;
  const parts = ip.toLowerCase().split('::');
  if (parts.length > 2) return ip.toLowerCase();
  const left = parts[0] ? parts[0].split(':').filter(Boolean) : [];
  const right = parts[1] ? parts[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (parts.length === 1 && left.length !== 8) return ip.toLowerCase();
  if (parts.length === 2 && missing < 0) return ip.toLowerCase();
  const full = [
    ...left,
    ...(parts.length === 2 ? Array(missing).fill('0') : []),
    ...right,
  ].map((g) => g.padStart(4, '0'));
  return full.join(':');
}

export function normalizeClientIp(rawIp) {
  if (!rawIp) return '';
  let clean = String(rawIp)
    .split(',')[0]
    .trim()
    .replace(/^\[|\]$/g, '')
    .replace(/^::ffff:/i, '')
    .toLowerCase();
  if (!clean) return '';
  return clean.includes(':') ? normalizeIpv6Address(clean) : clean;
}

function parseElevatedIpSet(rawList) {
  const list = Array.isArray(rawList)
    ? rawList
    : typeof rawList === 'string' && rawList.trim()
      ? rawList.split(',')
      : DEFAULT_ELEVATED_IPS;
  const normalized = new Set();
  for (const item of list) {
    const ip = normalizeClientIp(item);
    if (ip) normalized.add(ip);
  }
  return normalized;
}

export function isLoopbackOrDockerInternalIp(ip) {
  const clean = normalizeClientIp(ip);
  if (!clean) return false;
  if (clean === '127.0.0.1' || clean === '::1' || clean === 'localhost') return true;
  if (clean.startsWith('172.')) {
    const secondOctet = Number(clean.split('.')[1]);
    if (Number.isInteger(secondOctet) && secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }
  return false;
}

export function classifyRateLimitBucket(pathname = '/') {
  const cleanPath = String(pathname || '/').split('?')[0];
  if (STATIC_PATH_RE.test(cleanPath) || INTERNAL_OR_CRON_RE.test(cleanPath)) {
    return 'exempt';
  }
  if (PASSIVE_API_RE.test(cleanPath)) {
    return 'passive';
  }
  return 'primary';
}

export class HourlyIpRateLimiter {
  constructor({
    maxPerWindow = DEFAULT_MAX_PER_HOUR,
    passiveMaxPerWindow = DEFAULT_PASSIVE_PER_HOUR,
    elevatedMaxPerWindow = DEFAULT_ELEVATED_MAX_PER_HOUR,
    elevatedIps = DEFAULT_ELEVATED_IPS,
    windowSeconds = DEFAULT_WINDOW_SEC,
    maxTrackedKeys = MAX_TRACKED_KEYS,
    exemptVerifiedBots = true,
  } = {}) {
    this.maxPerWindow = readPositiveInt(maxPerWindow, DEFAULT_MAX_PER_HOUR);
    this.passiveMaxPerWindow = readPositiveInt(passiveMaxPerWindow, DEFAULT_PASSIVE_PER_HOUR);
    this.elevatedMaxPerWindow = readPositiveInt(elevatedMaxPerWindow, DEFAULT_ELEVATED_MAX_PER_HOUR);
    this.elevatedIps = parseElevatedIpSet(elevatedIps);
    this.windowMs = readPositiveInt(windowSeconds, DEFAULT_WINDOW_SEC) * 1000;
    this.maxTrackedKeys = readPositiveInt(maxTrackedKeys, MAX_TRACKED_KEYS);
    this.exemptVerifiedBots = exemptVerifiedBots !== false;
    this.buckets = new Map();
    this.stats = {
      allowedCount: 0,
      blockedCount: 0,
      exemptCount: 0,
      lastResetAt: new Date().toISOString(),
    };
  }

  pruneExpired(nowMs) {
    const cutoff = nowMs - this.windowMs;
    for (const [key, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.buckets.delete(key);
      } else if (active.length !== timestamps.length) {
        this.buckets.set(key, active);
      }
    }

    while (this.buckets.size >= this.maxTrackedKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (!oldestKey) break;
      this.buckets.delete(oldestKey);
    }
  }

  checkAndConsume({
    ip,
    pathname = '/',
    verifiedSearchBot = false,
    nowMs = Date.now(),
  } = {}) {
    const cleanIp = normalizeClientIp(ip);
    const bucketType = classifyRateLimitBucket(pathname);

    if (
      bucketType === 'exempt' ||
      isLoopbackOrDockerInternalIp(cleanIp) ||
      (this.exemptVerifiedBots && verifiedSearchBot) ||
      !cleanIp
    ) {
      this.stats.exemptCount += 1;
      return {
        allowed: true,
        exempt: true,
        bucket: bucketType,
        ip: cleanIp,
        limit: this.maxPerWindow,
        remaining: this.maxPerWindow,
        retryAfterSec: 0,
      };
    }

    const isElevatedIp = this.elevatedIps.has(cleanIp);
    const limit = isElevatedIp
      ? Math.max(this.elevatedMaxPerWindow, bucketType === 'passive' ? this.passiveMaxPerWindow : 0)
      : (bucketType === 'passive' ? this.passiveMaxPerWindow : this.maxPerWindow);
    const key = `${bucketType}:${cleanIp}`;

    if (this.buckets.size >= this.maxTrackedKeys && !this.buckets.has(key)) {
      this.pruneExpired(nowMs);
    }

    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) || [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= limit) {
      this.buckets.set(key, active);
      this.stats.blockedCount += 1;
      const oldestActiveTs = active[0] || nowMs;
      const retryAfterSec = Math.max(1, Math.ceil((oldestActiveTs + this.windowMs - nowMs) / 1000));
      return {
        allowed: false,
        exempt: false,
        bucket: bucketType,
        ip: cleanIp,
        limit,
        remaining: 0,
        retryAfterSec,
      };
    }

    active.push(nowMs);
    this.buckets.set(key, active);
    this.stats.allowedCount += 1;

    const resetAtMs = (active[0] || nowMs) + this.windowMs;
    return {
      allowed: true,
      exempt: false,
      bucket: bucketType,
      ip: cleanIp,
      limit,
      remaining: Math.max(0, limit - active.length),
      retryAfterSec: Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000)),
    };
  }

  getSummary(nowMs = Date.now()) {
    this.pruneExpired(nowMs);
    return {
      trackedKeys: this.buckets.size,
      maxPerHour: this.maxPerWindow,
      passiveMaxPerHour: this.passiveMaxPerWindow,
      elevatedMaxPerHour: this.elevatedMaxPerWindow,
      elevatedIpCount: this.elevatedIps.size,
      windowSeconds: Math.round(this.windowMs / 1000),
      ...this.stats,
    };
  }

  reset() {
    this.buckets.clear();
    this.stats = {
      allowedCount: 0,
      blockedCount: 0,
      exemptCount: 0,
      lastResetAt: new Date().toISOString(),
    };
  }
}

const globalKey = '__magneventsHourlyRateLimiter';

export function getSharedHourlyRateLimiter() {
  if (!globalThis[globalKey]) {
    globalThis[globalKey] = new HourlyIpRateLimiter({
      maxPerWindow: readPositiveInt(process.env.IP_RATE_LIMIT_MAX_PER_HOUR, DEFAULT_MAX_PER_HOUR),
      passiveMaxPerWindow: readPositiveInt(process.env.IP_RATE_LIMIT_PASSIVE_PER_HOUR, DEFAULT_PASSIVE_PER_HOUR),
      elevatedMaxPerWindow: readPositiveInt(process.env.IP_RATE_LIMIT_ELEVATED_MAX_PER_HOUR, DEFAULT_ELEVATED_MAX_PER_HOUR),
      elevatedIps: process.env.IP_RATE_LIMIT_ELEVATED_IPS ?? DEFAULT_ELEVATED_IPS,
      windowSeconds: readPositiveInt(process.env.IP_RATE_LIMIT_WINDOW_SEC, DEFAULT_WINDOW_SEC),
      exemptVerifiedBots: process.env.RATE_LIMIT_EXEMPT_VERIFIED_BOTS !== 'false',
    });
  }
  return globalThis[globalKey];
}
