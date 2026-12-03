import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';

/**
 * Endpoints and prefixes that MUST NEVER be rate-limited or blocked by bot throttling
 * so login, OTP, bookings, contact forms, artist searches, AI search, and health checks
 * remain 100% reliable for users.
 */
const NEVER_THROTTLE_PATTERNS = [
  /^\/api\/health(?:\/|$)/i,
  /^\/api\/contact(?:\/|$)/i,
  /^\/api\/bookings?(?:\/|$)/i,
  /^\/api\/ai-(?:search|chat|draft)(?:\/|$)/i,
  /^\/api\/campaigns(?:\/|$)/i,
  /^\/api\/hero-videos(?:\/|$)/i,
  /^\/api\/settings(?:\/|$)/i,
  /(?:login|otp|auth|signin|signup|verify|password|session)/i,
  /^\/artists(?:\/|$)/i,
  /^\/ai-search(?:\/|$)/i,
  /^\/book(?:\/|$)/i,
];

const EXPLOIT_PROBE_RE = /(\.php|\.asp|\.aspx|\.jsp|\.cgi|\.env|\.sql|\.bak|\.git|\/wp-admin|\/wp-login|\/wp-content|\/wp-includes|\/xmlrpc|\/phpmyadmin|\/autodiscover|\/cgi-bin|\/vendor\/|\/_profiler|\/actuator)/i;
const SCRIPT_UA_RE = /(python-requests|aiohttp|go-http-client|libwww-perl|curl\/|wget\/|scrapy|httpclient|masscan|zgrab|nikto|sqlmap|nuclei)/i;
const SCRAPER_UA_RE = /(ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|dataforseobot|ccbot|blexbot|imagesiftbot|diffbot|omgilibot|timpibot|velenpublicwebcrawler)/i;
const SEARCH_ENGINE_CLAIM_RE = /(googlebot|adsbot-google|apis-google|google-inspectiontool|bingbot|adidxbot|msnbot|applebot|duckduckbot)/i;

const dnsVerificationCache = new Map();
const DNS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function isProtectedUserRoute(pathname = '') {
  const pathOnly = String(pathname).split('?')[0];
  if (EXPLOIT_PROBE_RE.test(pathOnly)) return false;
  return NEVER_THROTTLE_PATTERNS.some((re) => re.test(pathOnly));
}

function ipv4ToInt(ip) {
  const parts = String(ip).trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    num = (num << 8) + n;
  }
  return num >>> 0;
}

function normalizeIp(rawIp) {
  if (!rawIp) return '';
  return String(rawIp).split(',')[0].trim().replace(/^::ffff:/i, '');
}

export function isIpInIpv4Cidr(ip, cidr) {
  const [rangeIp, prefixStr] = String(cidr).split('/');
  const ipInt = ipv4ToInt(ip);
  const rangeInt = ipv4ToInt(rangeIp);
  const prefix = Number(prefixStr);
  if (ipInt === null || rangeInt === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return false;
  }
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

export function expandIpv6ToBytes(ip) {
  if (!net.isIPv6(ip)) return null;
  const halves = ip.toLowerCase().split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const groups = [
    ...left,
    ...Array(halves.length === 2 ? missing : 0).fill('0'),
    ...right,
  ];
  if (groups.length !== 8) return null;
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 8; i++) {
    const val = parseInt(groups[i], 16);
    if (Number.isNaN(val) || val < 0 || val > 0xffff) return null;
    bytes[i * 2] = (val >> 8) & 0xff;
    bytes[i * 2 + 1] = val & 0xff;
  }
  return bytes;
}

export function isIpInCidr(rawIp, cidr) {
  const ip = normalizeIp(rawIp);
  if (!ip || !cidr || !cidr.includes('/')) return false;
  if (net.isIPv4(ip) && !cidr.includes(':')) {
    return isIpInIpv4Cidr(ip, cidr);
  }
  if (net.isIPv6(ip) && cidr.includes(':')) {
    const [rangeIp, prefixStr] = cidr.split('/');
    const prefix = Number(prefixStr);
    const ipBytes = expandIpv6ToBytes(ip);
    const rangeBytes = expandIpv6ToBytes(rangeIp);
    if (!ipBytes || !rangeBytes || !Number.isInteger(prefix) || prefix < 0 || prefix > 128) {
      return false;
    }
    const fullBytes = Math.floor(prefix / 8);
    const remBits = prefix % 8;
    for (let i = 0; i < fullBytes; i++) {
      if (ipBytes[i] !== rangeBytes[i]) return false;
    }
    if (remBits > 0) {
      const mask = (0xff << (8 - remBits)) & 0xff;
      if ((ipBytes[fullBytes] & mask) !== (rangeBytes[fullBytes] & mask)) return false;
    }
    return true;
  }
  return false;
}

export function isIpInCidrList(ip, cidrList = []) {
  const clean = normalizeIp(ip);
  if (!clean) return false;
  return cidrList.some((cidr) => isIpInCidr(clean, cidr));
}

/**
 * Performs official reverse-DNS + forward-DNS confirmation for Googlebot / Bingbot IPs
 * so spoofed User-Agent headers never bypass security controls.
 */
export async function verifySearchBotByDns(rawIp, claimedBotType = 'googlebot') {
  const ip = normalizeIp(rawIp);
  if (!ip || (!net.isIPv4(ip) && !net.isIPv6(ip))) {
    return { verified: false, reason: 'invalid_ip' };
  }

  const cacheKey = `${claimedBotType}:${ip}`;
  const cached = dnsVerificationCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < DNS_CACHE_TTL_MS) {
    return cached.result;
  }

  const allowedSuffixes =
    claimedBotType === 'bingbot'
      ? ['.search.msn.com']
      : ['.googlebot.com', '.google.com', '.googleusercontent.com'];

  let result = { verified: false, reason: 'rdns_mismatch' };
  try {
    const hostnames = await dns.reverse(ip);
    const matchedHost = hostnames.find((h) => {
      const lower = String(h).toLowerCase().replace(/\.$/, '');
      return allowedSuffixes.some((suffix) => lower.endsWith(suffix));
    });

    if (matchedHost) {
      const resolvedIps = net.isIPv6(ip)
        ? await dns.resolve6(matchedHost).catch(() => [])
        : await dns.resolve4(matchedHost).catch(() => []);
      const matchesForward = resolvedIps.some((r) => normalizeIp(r) === ip);
      result = matchesForward
        ? { verified: true, hostname: matchedHost, reason: 'rdns_fdns_confirmed' }
        : { verified: false, hostname: matchedHost, reason: 'fdns_mismatch' };
    }
  } catch {
    result = { verified: false, reason: 'rdns_lookup_failed' };
  }

  if (dnsVerificationCache.size > 2000) dnsVerificationCache.clear();
  dnsVerificationCache.set(cacheKey, { ts: Date.now(), result });
  return result;
}

/**
 * Classifies incoming traffic into 5 categories using multi-signal scoring:
 * 1. normal_human
 * 2. verified_search_crawler (verified Googlebot / Bingbot)
 * 3. unknown_crawler
 * 4. suspicious_bot
 * 5. malicious_bot
 *
 * Never blocks on a single User-Agent match alone; protected auth/OTP/booking/search paths
 * are always exempted from throttling.
 */
export function classifyTraffic(signals = {}, verifiedLists = {}) {
  const {
    ip = '',
    userAgent = '',
    pathname = '/',
    hasAcceptLanguage = true,
    hasAcceptHeader = true,
    requestsLastMinute = 1,
    uniquePathsLastMinute = 1,
    notFoundCount = 0,
    exploitProbeCount = 0,
    status404 = false,
  } = signals;

  const uaLower = String(userAgent || '').toLowerCase();
  const googleCidrs = verifiedLists.googleCidrs || [];
  const bingCidrs = verifiedLists.bingCidrs || [];

  // 1. Check verified search engine crawler IP ranges (or pre-verified rDNS)
  if (signals.verifiedCrawlerType === 'googlebot' || isIpInCidrList(ip, googleCidrs)) {
    return {
      category: 'verified_search_crawler',
      crawlerName: 'googlebot',
      action: 'allow',
      riskScore: 0,
      retryAfterSeconds: 0,
      reasons: ['verified_google_ip_range'],
    };
  }
  if (signals.verifiedCrawlerType === 'bingbot' || isIpInCidrList(ip, bingCidrs)) {
    return {
      category: 'verified_search_crawler',
      crawlerName: 'bingbot',
      action: 'allow',
      riskScore: 0,
      retryAfterSeconds: 0,
      reasons: ['verified_bing_ip_range'],
    };
  }

  // 2. Never rate-limit authentication, OTP, bookings, AI search, contact forms, or static assets
  if (isProtectedUserRoute(pathname)) {
    return {
      category: 'normal_human',
      action: 'allow',
      riskScore: 0,
      retryAfterSeconds: 0,
      reasons: ['protected_user_route_exempt'],
    };
  }

  let riskScore = 0;
  const reasons = [];

  const isClaimingSearchBot = SEARCH_ENGINE_CLAIM_RE.test(uaLower);
  const isSpoofedSearchBot =
    isClaimingSearchBot && (googleCidrs.length > 0 || bingCidrs.length > 0 || signals.dnsVerified === false);

  if (isSpoofedSearchBot) {
    riskScore += 45;
    reasons.push('spoofed_search_engine_ua');
  }

  if (EXPLOIT_PROBE_RE.test(pathname) || exploitProbeCount >= 5) {
    riskScore += exploitProbeCount >= 5 ? 60 : 35;
    reasons.push('exploit_probe_pattern');
  }

  if (SCRIPT_UA_RE.test(uaLower)) {
    riskScore += 25;
    reasons.push('script_client_signature');
  } else if (SCRAPER_UA_RE.test(uaLower)) {
    riskScore += 20;
    reasons.push('aggressive_scraper_signature');
  }

  if (!hasAcceptLanguage && !hasAcceptHeader) {
    riskScore += 15;
    reasons.push('missing_browser_headers');
  }

  if (requestsLastMinute >= 120) {
    riskScore += 45;
    reasons.push('extreme_request_velocity');
  } else if (requestsLastMinute >= 45) {
    riskScore += 25;
    reasons.push('elevated_request_velocity');
  }

  if (uniquePathsLastMinute >= 35) {
    riskScore += 30;
    reasons.push('broad_url_sweep');
  }

  if (notFoundCount >= 15 || (status404 && notFoundCount >= 8)) {
    riskScore += 35;
    reasons.push('repeated_404_enumeration');
  }

  // Normal human browser traffic: has browser headers, reasonable rate, no probes
  const looksAutomated =
    riskScore >= 20 ||
    ((/bot|crawler|spider|slurp/i.test(uaLower) || SCRIPT_UA_RE.test(uaLower)) && !isClaimingSearchBot);

  if (!looksAutomated) {
    return {
      category: 'normal_human',
      action: 'allow',
      riskScore,
      retryAfterSeconds: 0,
      reasons: reasons.length ? reasons : ['standard_browser_pattern'],
    };
  }

  // Only block temporarily after multiple sustained malicious signals (never innocent clicks or carrier NAT)
  if (riskScore >= 85 && (exploitProbeCount >= 5 || notFoundCount >= 15 || isSpoofedSearchBot || requestsLastMinute >= 120)) {
    return {
      category: 'malicious_bot',
      action: 'block_temp',
      riskScore,
      retryAfterSeconds: 900, // 15-minute expiring block
      reasons,
    };
  }

  if (riskScore >= 45) {
    const retryAfter = riskScore >= 65 ? 120 : 30;
    return {
      category: 'suspicious_bot',
      action: 'throttle',
      riskScore,
      retryAfterSeconds: retryAfter,
      reasons,
    };
  }

  return {
    category: 'unknown_crawler',
    action: 'monitor',
    riskScore,
    retryAfterSeconds: 0,
    reasons: reasons.length ? reasons : ['unrecognized_crawler_monitored'],
  };
}

/**
 * Lightweight shared JSON state store for expiring bot blocks across container reloads/cron ticks
 * without requiring Redis or ElastiCache.
 */
export class ExpiringBotBlockStore {
  constructor(filePath = '/tmp/magnevents-bot-blocks.json') {
    this.filePath = filePath;
  }

  readActiveBlocks(now = Date.now()) {
    try {
      if (!fs.existsSync(this.filePath)) return {};
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      const active = {};
      for (const [ip, entry] of Object.entries(parsed || {})) {
        if (entry && Number(entry.expiresAt) > now) {
          active[ip] = entry;
        }
      }
      return active;
    } catch {
      return {};
    }
  }

  recordTempBlock(ip, { ttlSeconds = 900, category = 'malicious_bot', reasons = [] } = {}, now = Date.now()) {
    const clean = normalizeIp(ip);
    if (!clean) return;
    const active = this.readActiveBlocks(now);
    const prevCount = Number(active[clean]?.strikes || 0) + 1;
    // Progressive TTL capped at 1 hour; always auto-expires
    const cappedTtl = Math.min(3600, ttlSeconds * (prevCount > 1 ? 2 : 1));
    active[clean] = {
      category,
      reasons,
      strikes: prevCount,
      blockedAt: new Date(now).toISOString(),
      expiresAt: now + cappedTtl * 1000,
    };
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(active, null, 2), 'utf8');
    } catch {
      // ignore non-writable read-only test paths
    }
    return active[clean];
  }
}
