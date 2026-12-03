import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HourlyIpRateLimiter,
  classifyRateLimitBucket,
  isLoopbackOrDockerInternalIp,
} from '../lib/security/ipRateLimiter.js';

test('HourlyIpRateLimiter allows up to 15 primary requests/hour and blocks the 16th with 429 retry metadata', () => {
  const limiter = new HourlyIpRateLimiter({
    maxPerWindow: 15,
    passiveMaxPerWindow: 60,
    windowSeconds: 3600,
    exemptVerifiedBots: true,
  });

  const t0 = 1796300000000;
  for (let i = 1; i <= 15; i += 1) {
    const res = limiter.checkAndConsume({
      ip: '203.0.113.42',
      pathname: `/city/delhi`,
      nowMs: t0 + i * 1000,
    });
    assert.equal(res.allowed, true, `Request #${i} should be allowed`);
    assert.equal(res.remaining, 15 - i);
  }

  const blocked = limiter.checkAndConsume({
    ip: '203.0.113.42',
    pathname: '/artists/mumbai',
    nowMs: t0 + 20 * 1000,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 3500 && blocked.retryAfterSec <= 3600);

  // Different IP remains unaffected
  const otherIp = limiter.checkAndConsume({
    ip: '198.51.100.7',
    pathname: '/city/delhi',
    nowMs: t0 + 25 * 1000,
  });
  assert.equal(otherIp.allowed, true);
  assert.equal(otherIp.remaining, 14);

  // After 1 hour slides past initial requests, access recovers cleanly
  const afterHour = limiter.checkAndConsume({
    ip: '203.0.113.42',
    pathname: '/city/delhi',
    nowMs: t0 + 3602 * 1000,
  });
  assert.equal(afterHour.allowed, true);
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
