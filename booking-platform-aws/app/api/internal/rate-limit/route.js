import { NextResponse } from 'next/server';
import { getSharedHourlyRateLimiter } from '@/lib/security/ipRateLimiter.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function buildHeaders(result) {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Retry-After': String(result.retryAfterSec),
  };
}

function handleCheck(req) {
  const isInternalHeader = req.headers.get('x-internal-ratelimit') === '1';
  if (!isInternalHeader) {
    return NextResponse.json(
      { error: 'Forbidden: internal rate-limit check endpoint' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const limiter = getSharedHourlyRateLimiter();
  const url = new URL(req.url);
  if (url.searchParams.get('mode') === 'stats') {
    return NextResponse.json(limiter.getSummary(), {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const rawIp =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for') ||
    '';
  const originalUri = req.headers.get('x-original-uri') || '/';
  const verifiedBot = req.headers.get('x-verified-search-bot') === '1';

  const result = limiter.checkAndConsume({
    ip: rawIp,
    pathname: originalUri,
    verifiedSearchBot: verifiedBot,
  });

  const headers = buildHeaders(result);
  if (!result.allowed) {
    // Nginx ngx_http_auth_request_module intercepts 403 and serves HTTP 429 via @rate_limited.
    return new NextResponse(null, {
      status: 403,
      headers: {
        ...headers,
        'X-RateLimit-Exceeded': '1',
      },
    });
  }

  return new NextResponse(null, { status: 200, headers });
}

export async function GET(req) {
  return handleCheck(req);
}

export async function HEAD(req) {
  return handleCheck(req);
}
