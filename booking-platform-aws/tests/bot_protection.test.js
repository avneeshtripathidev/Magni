const { describe, it } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

describe('Intelligent Bot Detection & Bot-Only Rate Limiting Tests', async () => {
  const {
    isProtectedUserRoute,
    isIpInCidr,
    isIpInCidrList,
    classifyTraffic,
    ExpiringBotBlockStore,
  } = await import('../lib/security/botDetector.mjs');

  const verifiedLists = {
    googleCidrs: ['66.249.64.0/19', '2001:4860:4801::/48'],
    bingCidrs: ['40.77.167.0/24', '157.55.39.0/24'],
  };

  it('always exempts normal human visitors and protected booking/auth/OTP/AI routes', () => {
    const human = classifyTraffic({
      ip: '49.36.128.45',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
      pathname: '/weddings',
      hasAcceptLanguage: true,
      hasAcceptHeader: true,
      requestsLastMinute: 12,
    }, verifiedLists);

    assert.strictEqual(human.category, 'normal_human');
    assert.strictEqual(human.action, 'allow');
    assert.strictEqual(human.retryAfterSeconds, 0);

    const protectedPaths = [
      '/api/contact',
      '/api/bookings/create',
      '/api/ai-search',
      '/api/ai-chat',
      '/api/health',
      '/login',
      '/otp/verify',
      '/auth/callback',
      '/artists/live-singers-in-mumbai',
    ];

    for (const pathname of protectedPaths) {
      assert.strictEqual(isProtectedUserRoute(pathname), true, `${pathname} must be protected`);
      const res = classifyTraffic({
        ip: '198.51.100.77',
        userAgent: 'python-requests/2.31.0',
        pathname,
        hasAcceptLanguage: false,
        hasAcceptHeader: false,
        requestsLastMinute: 200,
      }, verifiedLists);
      assert.strictEqual(res.action, 'allow');
      assert.strictEqual(res.category, 'normal_human');
    }
  });

  it('allows verified Googlebot & Bingbot on official IPv4 and IPv6 CIDR ranges', () => {
    assert.strictEqual(isIpInCidr('66.249.66.1', '66.249.64.0/19'), true);
    assert.strictEqual(isIpInCidr('2001:4860:4801:10::5', '2001:4860:4801::/48'), true);
    assert.strictEqual(isIpInCidrList('40.77.167.25', verifiedLists.bingCidrs), true);

    const googleRes = classifyTraffic({
      ip: '66.249.66.10',
      userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      pathname: '/singers-in-mumbai',
      requestsLastMinute: 180,
    }, verifiedLists);
    assert.strictEqual(googleRes.category, 'verified_search_crawler');
    assert.strictEqual(googleRes.crawlerName, 'googlebot');
    assert.strictEqual(googleRes.action, 'allow');

    const bingRes = classifyTraffic({
      ip: '40.77.167.12',
      userAgent: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      pathname: '/djs-in-delhi',
      requestsLastMinute: 90,
    }, verifiedLists);
    assert.strictEqual(bingRes.category, 'verified_search_crawler');
    assert.strictEqual(bingRes.crawlerName, 'bingbot');
    assert.strictEqual(bingRes.action, 'allow');
  });

  it('detects spoofed Googlebot User-Agent on non-Google IPs and applies bot-only throttling', () => {
    const spoofed = classifyTraffic({
      ip: '203.0.113.99',
      userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      pathname: '/live-bands',
      hasAcceptLanguage: false,
      hasAcceptHeader: false,
      requestsLastMinute: 15,
    }, verifiedLists);

    assert.notStrictEqual(spoofed.category, 'verified_search_crawler');
    assert.ok(spoofed.reasons.includes('spoofed_search_engine_ua'));
    assert.ok(spoofed.riskScore >= 45 && spoofed.riskScore < 85);
    assert.strictEqual(spoofed.action, 'throttle');
    assert.ok(spoofed.retryAfterSeconds >= 30);
  });

  it('monitors unknown crawlers without immediate false blocking', () => {
    const unknown = classifyTraffic({
      ip: '192.0.2.44',
      userAgent: 'CustomPartnerIndexerBot/1.0',
      pathname: '/pricing',
      hasAcceptLanguage: false,
      hasAcceptHeader: true,
      requestsLastMinute: 5,
    }, verifiedLists);

    assert.strictEqual(unknown.category, 'unknown_crawler');
    assert.strictEqual(unknown.action, 'monitor');
    assert.strictEqual(unknown.retryAfterSeconds, 0);
  });

  it('temporarily blocks confirmed multi-signal malicious bots and auto-expires blocks', () => {
    const malicious = classifyTraffic({
      ip: '198.51.100.200',
      userAgent: 'python-requests/2.31.0',
      pathname: '/wp-login.php',
      hasAcceptLanguage: false,
      hasAcceptHeader: false,
      requestsLastMinute: 140,
      uniquePathsLastMinute: 60,
      exploitProbeCount: 5,
      notFoundCount: 20,
      status404: true,
    }, verifiedLists);

    assert.strictEqual(malicious.category, 'malicious_bot');
    assert.strictEqual(malicious.action, 'block_temp');
    assert.strictEqual(malicious.retryAfterSeconds, 900);

    const storePath = path.join(os.tmpdir(), `magnevents-bot-test-${Date.now()}.json`);
    try {
      const store = new ExpiringBotBlockStore(storePath);
      const t0 = 1_700_000_000_000;
      const entry = store.recordTempBlock('198.51.100.200', { ttlSeconds: 900, reasons: malicious.reasons }, t0);
      assert.strictEqual(entry.strikes, 1);

      const activeNow = store.readActiveBlocks(t0 + 60_000);
      assert.ok(activeNow['198.51.100.200']);

      const afterExpiry = store.readActiveBlocks(t0 + 901_000);
      assert.strictEqual(afterExpiry['198.51.100.200'], undefined);
    } finally {
      if (fs.existsSync(storePath)) fs.unlinkSync(storePath);
    }
  });
});
