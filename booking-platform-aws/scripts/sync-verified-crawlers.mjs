#!/usr/bin/env node
/**
 * Lightweight Bot Sync & Verified Crawler Updater for AWS EC2 Nginx + Next.js
 * - Fetches official Googlebot & Bingbot published CIDR IP ranges
 * - Parses recent Nginx access log tail using multi-signal botDetector rules
 * - Writes auto-expiring Nginx maps (no Redis / ElastiCache / paid WAF needed)
 * - Emits structured JSON bot telemetry to stdout
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  classifyTraffic,
  verifySearchBotByDns,
  ExpiringBotBlockStore,
} from '../lib/security/botDetector.mjs';

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const GENERATED_DIR = process.env.NGINX_GENERATED_DIR || path.join(ROOT_DIR, 'nginx', 'generated');
const ACCESS_LOG_PATH = process.env.NGINX_ACCESS_LOG || (
  fs.existsSync('/var/log/magnevents-nginx/bot_audit.log')
    ? '/var/log/magnevents-nginx/bot_audit.log'
    : '/var/log/nginx/bot_audit.log'
);
const BLOCK_STORE_PATH = process.env.BOT_BLOCK_STORE || '/tmp/magnevents-bot-blocks.json';

async function fetchJsonSafely(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchTextSafely(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

const DEFAULT_CLOUDFLARE_CIDRS = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22',
  '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
  '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32',
  '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

async function loadOfficialCrawlerRanges() {
  const cacheFile = path.join(GENERATED_DIR, 'official-crawlers-cache.json');
  const [googleJson, specialJson, bingJson, cfV4Text, cfV6Text] = await Promise.all([
    fetchJsonSafely('https://developers.google.com/search/apis/ipranges/googlebot.json'),
    fetchJsonSafely('https://developers.google.com/search/apis/ipranges/special-crawlers.json'),
    fetchJsonSafely('https://www.bing.com/toolbox/bingbot.json'),
    fetchTextSafely('https://www.cloudflare.com/ips-v4'),
    fetchTextSafely('https://www.cloudflare.com/ips-v6'),
  ]);

  let googleCidrs = [];
  let bingCidrs = [];
  let cloudflareCidrs = [];

  for (const rawList of [cfV4Text, cfV6Text]) {
    if (typeof rawList === 'string' && rawList.trim()) {
      for (const line of rawList.split(/\r?\n/)) {
        const cidr = line.trim();
        if (cidr && !cidr.startsWith('#') && cidr.includes('/')) {
          cloudflareCidrs.push(cidr);
        }
      }
    }
  }

  for (const src of [googleJson, specialJson]) {
    if (src?.prefixes && Array.isArray(src.prefixes)) {
      for (const p of src.prefixes) {
        if (p.ipv4Prefix) googleCidrs.push(p.ipv4Prefix);
        if (p.ipv6Prefix) googleCidrs.push(p.ipv6Prefix);
      }
    }
  }
  if (bingJson?.prefixes && Array.isArray(bingJson.prefixes)) {
    for (const p of bingJson.prefixes) {
      if (p.ipv4Prefix) bingCidrs.push(p.ipv4Prefix);
      if (p.ipv6Prefix) bingCidrs.push(p.ipv6Prefix);
    }
  }

  if (cloudflareCidrs.length === 0) {
    cloudflareCidrs = [...DEFAULT_CLOUDFLARE_CIDRS];
  }

  if (googleCidrs.length > 0 || bingCidrs.length > 0) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify({ updatedAt: new Date().toISOString(), googleCidrs, bingCidrs, cloudflareCidrs }, null, 2));
    return { googleCidrs, bingCidrs, cloudflareCidrs };
  }

  if (fs.existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      return {
        googleCidrs: cached.googleCidrs || [],
        bingCidrs: cached.bingCidrs || [],
        cloudflareCidrs: cached.cloudflareCidrs?.length ? cached.cloudflareCidrs : [...DEFAULT_CLOUDFLARE_CIDRS],
      };
    } catch {}
  }

  return { googleCidrs: [], bingCidrs: [], cloudflareCidrs: [...DEFAULT_CLOUDFLARE_CIDRS] };
}

function writeNginxMaps({ googleCidrs, bingCidrs, cloudflareCidrs = DEFAULT_CLOUDFLARE_CIDRS, activeBlocks }) {
  fs.mkdirSync(GENERATED_DIR, { recursive: true });

  const realIpLines = [
    '# Auto-generated Cloudflare trusted proxy CIDRs for true visitor IP restoration',
    ...(cloudflareCidrs.length ? cloudflareCidrs : DEFAULT_CLOUDFLARE_CIDRS).map((c) => `set_real_ip_from ${c};`),
    'real_ip_header CF-Connecting-IP;',
    'real_ip_recursive on;',
    '',
  ];
  fs.writeFileSync(path.join(GENERATED_DIR, 'cloudflare_realip.conf'), realIpLines.join('\n'));

  const verifiedLines = [
    '# Auto-generated verified search crawler IP ranges (exempt from bot throttling)',
    'geo $verified_search_bot {',
    '    default 0;',
    ...googleCidrs.map((c) => `    ${c} 1; # Googlebot`),
    ...bingCidrs.map((c) => `    ${c} 1; # Bingbot`),
    '}',
    '',
  ];
  fs.writeFileSync(path.join(GENERATED_DIR, 'verified_crawlers.conf'), verifiedLines.join('\n'));

  const blockedLines = [
    '# Auto-expiring temporary block map for confirmed malicious bots only',
    'geo $malicious_bot_blocked {',
    '    default 0;',
    ...Object.keys(activeBlocks).map((ip) => `    ${ip} 1; # expires ${activeBlocks[ip].expiresAt}`),
    '}',
    '',
  ];
  fs.writeFileSync(path.join(GENERATED_DIR, 'blocked_bots.conf'), blockedLines.join('\n'));
}

const ENABLE_IP_BLOCKING = process.env.ENABLE_IP_BLOCKING === 'true';

async function analyzeLogsAndSyncBlocks(ranges) {
  const store = new ExpiringBotBlockStore(BLOCK_STORE_PATH);
  const stats = {
    verified_googlebot: 0,
    verified_bingbot: 0,
    unknown_crawler: 0,
    suspicious_bot: 0,
    blocked_malicious_bot: 0,
    http_403: 0,
    http_429: 0,
  };

  if (fs.existsSync(ACCESS_LOG_PATH)) {
    const raw = fs.readFileSync(ACCESS_LOG_PATH, 'utf8');
    const lines = raw.split(/\r?\n/).slice(-5000).filter(Boolean);
    const ipAgg = new Map();

    const nowEpochSec = Date.now() / 1000;
    const LOOKBACK_WINDOW_SEC = 300; // Only score recent 5-minute window so old hits never re-trigger expired blocks
    // Expects pipe-delimited bot_audit format: `$remote_addr|$status|$request_uri|$http_user_agent|$http_accept_language|$msec`
    for (const line of lines) {
      let ip = '';
      let status = 200;
      let uri = '/';
      let ua = '';
      let acceptLang = '';
      let lineSec = nowEpochSec;

      if (line.includes('|')) {
        const parts = line.split('|');
        ip = (parts[0] || '').trim();
        status = Number(parts[1] || 200);
        uri = (parts[2] || '/').trim();
        ua = (parts[3] || '').trim();
        acceptLang = (parts[4] || '').trim();
        if (parts[5]) lineSec = Number(parts[5]) || nowEpochSec;
      } else {
        const m = line.match(/^(\S+)\s+\S+\s+\S+\s+\[[^\]]+\]\s+"[A-Z]+\s+(\S+)[^"]*"\s+(\d{3})\s+\S+\s+"[^"]*"\s+"([^"]*)"/);
        if (!m) continue;
        ip = m[1];
        uri = m[2];
        status = Number(m[3]);
        ua = m[4];
      }

      if (nowEpochSec - lineSec > LOOKBACK_WINDOW_SEC) continue;

      if (status === 403) stats.http_403 += 1;
      if (status === 429) stats.http_429 += 1;
      const inLastMinute = nowEpochSec - lineSec <= 60;

      if (!ipAgg.has(ip)) {
        ipAgg.set(ip, {
          ip,
          ua,
          lastUri: uri,
          count: 0,
          paths: new Set(),
          notFoundCount: 0,
          exploitProbeCount: 0,
          humanBrowserHits: 0,
          hasAcceptLanguage: Boolean(acceptLang),
        });
      }
      const rec = ipAgg.get(ip);
      if (inLastMinute) {
        rec.count += 1;
        rec.paths.add(uri.split('?')[0]);
      }
      rec.lastUri = uri;
      if (acceptLang) {
        rec.hasAcceptLanguage = true;
        if (status >= 200 && status < 400 && !/bot|crawler|spider|curl|wget|python/i.test(ua)) {
          rec.humanBrowserHits += 1;
        }
      }
      if (status === 404) rec.notFoundCount += 1;
      if (/(\.php|\.env|\.sql|\/wp-admin|\/wp-login|\/xmlrpc|\/phpmyadmin)/i.test(uri)) rec.exploitProbeCount += 1;
    }

    for (const rec of ipAgg.values()) {
      let verifiedType = null;
      if (/googlebot|adsbot-google/i.test(rec.ua)) {
        const dnsCheck = await verifySearchBotByDns(rec.ip, 'googlebot');
        if (dnsCheck.verified) verifiedType = 'googlebot';
      } else if (/bingbot/i.test(rec.ua)) {
        const dnsCheck = await verifySearchBotByDns(rec.ip, 'bingbot');
        if (dnsCheck.verified) verifiedType = 'bingbot';
      }

      let verdict = classifyTraffic(
        {
          ip: rec.ip,
          userAgent: rec.ua,
          pathname: rec.lastUri,
          hasAcceptLanguage: rec.hasAcceptLanguage,
          requestsLastMinute: rec.count,
          uniquePathsLastMinute: rec.paths.size,
          notFoundCount: rec.notFoundCount,
          exploitProbeCount: rec.exploitProbeCount,
          verifiedCrawlerType: verifiedType,
        },
        ranges
      );

      // Protect CGNAT / shared office IPs where real humans are actively browsing
      if (rec.humanBrowserHits >= 2 && verdict.category === 'malicious_bot') {
        verdict = {
          ...verdict,
          category: 'suspicious_bot',
          action: 'throttle',
        };
      }

      if (verdict.category === 'verified_search_crawler') {
        if (verdict.crawlerName === 'bingbot') stats.verified_bingbot += rec.count;
        else stats.verified_googlebot += rec.count;
      } else if (verdict.category === 'unknown_crawler') {
        stats.unknown_crawler += 1;
      } else if (verdict.category === 'suspicious_bot') {
        stats.suspicious_bot += 1;
      } else if (verdict.category === 'malicious_bot') {
        stats.blocked_malicious_bot += 1;
        if (ENABLE_IP_BLOCKING) {
          store.recordTempBlock(rec.ip, {
            ttlSeconds: verdict.retryAfterSeconds,
            category: verdict.category,
            reasons: verdict.reasons,
          });
        }
      }
    }
  }

  const activeBlocks = ENABLE_IP_BLOCKING ? store.readActiveBlocks() : {};
  writeNginxMaps({ ...ranges, activeBlocks });
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), mode: ENABLE_IP_BLOCKING ? 'enforcing' : 'monitor_only', activeTempBlocks: Object.keys(activeBlocks).length, stats }));
}

const ranges = await loadOfficialCrawlerRanges();
await analyzeLogsAndSyncBlocks(ranges);
