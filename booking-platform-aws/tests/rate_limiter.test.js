import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HourlyIpRateLimiter,
  classifyRateLimitBucket,
  isLoopbackOrDockerInternalIp,
} from '../lib/security/ipRateLimiter.js';

test('HourlyIpRateLimiter allows up to 50 primary requests/hour by default and blocks the 51st with 429 retry metadata', () => {
  const limiter = new HourlyIpRateLimiter();

  const t0 = 1796300000000;
  for (let i = 1; i <= 50; i += 1) {
    const res = limiter.checkAndConsume({
      ip: '203.0.113.42',
      pathname: `/city/delhi`,
      nowMs: t0 + i * 1000,
    });
    assert.equal(res.allowed, true, `Request #${i} should be allowed`);
    assert.equal(res.remaining, 50 - i);
  }

  const blocked = limiter.checkAndConsume({
    ip: '203.0.113.42',
    pathname: '/artists/mumbai',
    nowMs: t0 + 55 * 1000,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 3500 && blocked.retryAfterSec <= 3600);

  // Different IP remains unaffected
  const otherIp = limiter.checkAndConsume({
    ip: '198.51.100.7',
    pathname: '/city/delhi',
    nowMs: t0 + 60 * 1000,
  });
  assert.equal(otherIp.allowed, true);
  assert.equal(otherIp.remaining, 49);

  // After 1 hour slides past initial requests, access recovers cleanly
  const afterHour = limiter.checkAndConsume({
    ip: '203.0.113.42',
    pathname: '/city/delhi',
    nowMs: t0 + 3602 * 1000,
  });
  assert.equal(afterHour.allowed, true);
});

test('HourlyIpRateLimiter grants 300 req/hour to elevated operator IPv4 and IPv6 addresses', () => {
  const limiter = new HourlyIpRateLimiter();
  const t0 = 1796300000000;

  // IPv4 operator address: 49.43.163.196 -> 300/hr
  for (let i = 1; i <= 300; i += 1) {
    const res = limiter.checkAndConsume({
      ip: '49.43.163.196',
      pathname: `/artist/abhishek-singh-live-31`,
      nowMs: t0 + i * 100,
    });
    assert.equal(res.allowed, true, `Operator IPv4 request #${i} should be allowed`);
    assert.equal(res.limit, 300);
    assert.equal(res.remaining, 300 - i);
  }
  const v4Blocked = limiter.checkAndConsume({
    ip: '49.43.163.196',
    pathname: '/artist/abhishek-singh-live-31',
    nowMs: t0 + 35000,
  });
  assert.equal(v4Blocked.allowed, false);
  assert.equal(v4Blocked.limit, 300);

  // IPv6 operator address (both compressed and expanded uppercase forms match!)
  const v6Res1 = limiter.checkAndConsume({
    ip: '2001:4860:7:805::8a',
    pathname: '/city/delhi',
    nowMs: t0 + 1000,
  });
  assert.equal(v6Res1.allowed, true);
  assert.equal(v6Res1.limit, 300);
  assert.equal(v6Res1.remaining, 299);

  const v6Res2 = limiter.checkAndConsume({
    ip: '2001:4860:0007:0805:0000:0000:0000:008A',
    pathname: '/artists/delhi',
    nowMs: t0 + 2000,
  });
  assert.equal(v6Res2.allowed, true);
  assert.equal(v6Res2.limit, 300);
  assert.equal(v6Res2.remaining, 298);
});

test('HourlyIpRateLimiter exempts verified search crawlers, loopback/internal probes, and static assets', () => {
  const limiter = new HourlyIpRateLimiter({ maxPerWindow: 15, windowSeconds: 3600 });
  const t0 = 1796300000000;

  assert.equal(classifyRateLimitBucket('/_next/static/chunks/app.js'), 'exempt');
  assert.equal(classifyRateLimitBucket('/posters/singer.webp'), 'exempt');
  assert.equal(classifyRateLimitBucket('/api/health'), 'exempt');
  assert.equal(classifyRateLimitBucket('/api/analytics'), 'passive');
  assert.equal(classifyRateLimitBucket('/api/contact'), 'primary');
  assert.equal(isLoopbackOrDockerInternalIp('127.0.0.1'), true);
  assert.equal(isLoopbackOrDockerInternalIp('172.18.0.1'), true);
  assert.equal(isLoopbackOrDockerInternalIp('8.8.8.8'), false);

  for (let i = 0; i < 40; i += 1) {
    const botRes = limiter.checkAndConsume({
      ip: '66.249.67.64',
      pathname: `/singer-in-city-${i}`,
      verifiedSearchBot: true,
      nowMs: t0 + i * 100,
    });
    assert.equal(botRes.allowed, true);
    assert.equal(botRes.exempt, true);
  }
});
