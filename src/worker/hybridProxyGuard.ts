/**
 * Magnevents Cloudflare Worker Edge Proxy Guard
 * File: src/worker/hybridProxyGuard.ts
 * 
 * Production-ready Cloudflare Worker reverse-proxy & security gateway interfacing
 * Cloudflare Edge (magnevents.in) with the Vercel Origin (*.vercel.app).
 * 
 * Features:
 * 1. Origin Lockdown via Shared Secret (X-Origin-Verify)
 * 2. ACME & Vercel SSL Bypass (/.well-known/acme-challenge/* and /.well-known/vercel/*)
 * 3. Single-Hop Canonical Domain & Trailing-Slash 301 Normalization
 * 4. Client IP & Geolocation Forwarding (CF-Connecting-IP, True-Client-IP, X-Forwarded-For)
 * 5. Cache Desync Prevention (Zero-cache for HTML, Immutable for /_next/static/)
 * 6. Internal Origin Header Stripping (conceals x-vercel-id, x-vercel-cache)
 * 7. Unified Enterprise HTTP Security Headers (HSTS, CSP, X-Frame-Options, Permissions-Policy)
 */

export interface Env {
  // Secret token shared between Cloudflare and Vercel
  ORIGIN_VERIFY_SECRET: string;
  // Vercel origin hostname (e.g. magnivercel.vercel.app)
  VERCEL_ORIGIN_HOST: string;
  // Canonical public host (www.magnevents.in)
  CANONICAL_HOST?: string;
  // Optional environment (production / staging)
  ENVIRONMENT?: string;
}

const CANONICAL_DOMAIN = 'www.magnevents.in';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const pathname = url.pathname;

    // =========================================================================
    // 1. SSL & ACME CHALLENGE PASS-THROUGH (Never block or redirect)
    // =========================================================================
    if (
      pathname.startsWith('/.well-known/acme-challenge/') ||
      pathname.startsWith('/.well-known/vercel/')
    ) {
      const originUrl = new URL(request.url);
      originUrl.hostname = env.VERCEL_ORIGIN_HOST || 'magnivercel.vercel.app';
      return fetch(new Request(originUrl.toString(), request));
    }

    // =========================================================================
    // 2. SINGLE-HOP CANONICAL HOST ENFORCEMENT (magnevents.in -> www.magnevents.in)
    // =========================================================================
    if (host === 'magnevents.in') {
      url.hostname = CANONICAL_DOMAIN;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // =========================================================================
    // 3. TRAILING SLASH NORMALIZATION (/artists/ -> /artists)
    // =========================================================================
    if (pathname.length > 1 && pathname.endsWith('/')) {
      url.pathname = pathname.slice(0, -1);
      return Response.redirect(url.toString(), 301);
    }

    // =========================================================================
    // 4. ARTIST SLUG NORMALIZATION (spaces & casing -> lowercase-kebab-case)
    // =========================================================================
    if (pathname.startsWith('/artist/')) {
      const rawSlug = pathname.slice(8);
      let decoded = '';
      try {
        decoded = decodeURIComponent(rawSlug).trim();
      } catch {
        decoded = rawSlug.trim();
      }

      if (/[A-Z\s_]/.test(decoded) || /[^a-z0-9-]/.test(decoded.toLowerCase())) {
        const normalized = decoded
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');
        if (normalized && normalized !== rawSlug) {
          url.pathname = `/artist/${normalized}`;
          return Response.redirect(url.toString(), 301);
        }
      }
    }

    // =========================================================================
    // 5. CONSTRUCT SECURE UPSTREAM REQUEST TO VERCEL ORIGIN
    // =========================================================================
    const originHost = env.VERCEL_ORIGIN_HOST || 'magnivercel.vercel.app';
    const upstreamUrl = new URL(request.url);
    upstreamUrl.hostname = originHost;
    upstreamUrl.protocol = 'https:';

    // Clone headers and inject hybrid security & visitor tracing headers
    const upstreamHeaders = new Headers(request.headers);

    // Inject shared secret token for Vercel origin validation
    if (env.ORIGIN_VERIFY_SECRET) {
      upstreamHeaders.set('X-Origin-Verify', env.ORIGIN_VERIFY_SECRET);
    }

    // Forward true client IP and Cloudflare Edge Geolocation to Vercel
    const clientIp = request.headers.get('cf-connecting-ip') || '';
    if (clientIp) {
      upstreamHeaders.set('CF-Connecting-IP', clientIp);
      upstreamHeaders.set('True-Client-IP', clientIp);
      upstreamHeaders.set('X-Real-IP', clientIp);
      const existingFwd = request.headers.get('x-forwarded-for');
      upstreamHeaders.set('X-Forwarded-For', existingFwd ? `${existingFwd}, ${clientIp}` : clientIp);
    }

    // Forward Cloudflare Geolocation headers
    const cfRay = request.headers.get('cf-ray');
    if (cfRay) upstreamHeaders.set('X-CF-Ray', cfRay);
    
    // Cloudflare Edge Geolocation
    const cf = (request as any).cf;
    if (cf) {
      if (cf.country) upstreamHeaders.set('CF-IPCountry', cf.country);
      if (cf.city) upstreamHeaders.set('CF-IPCity', encodeURIComponent(cf.city));
      if (cf.region) upstreamHeaders.set('CF-Region', encodeURIComponent(cf.region));
      if (cf.postalCode) upstreamHeaders.set('CF-Postal-Code', cf.postalCode);
      if (cf.latitude) upstreamHeaders.set('CF-IPLatitude', String(cf.latitude));
      if (cf.longitude) upstreamHeaders.set('CF-IPLongitude', String(cf.longitude));
      if (cf.timezone) upstreamHeaders.set('CF-Timezone', cf.timezone);
    }

    // Preserve public host header so Vercel can route SSR and canonicals correctly
    upstreamHeaders.set('X-Forwarded-Host', CANONICAL_DOMAIN);
    upstreamHeaders.set('X-Forwarded-Proto', 'https');

    const upstreamRequest = new Request(upstreamUrl.toString(), {
      method: request.method,
      headers: upstreamHeaders,
      body: request.body,
      redirect: 'manual', // Never auto-follow redirects at proxy layer
    });

    // =========================================================================
    // 6. FETCH FROM VERCEL ORIGIN & POST-PROCESS RESPONSE
    // =========================================================================
    let originResponse: Response;
    try {
      originResponse = await fetch(upstreamRequest);
    } catch (err: any) {
      return new Response(
        JSON.stringify({ error: 'Origin Gateway Timeout', message: 'Unable to reach application origin server.' }),
        { status: 504, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Clone response headers for customization
    const responseHeaders = new Headers(originResponse.headers);

    // =========================================================================
    // 7. CONCEAL INTERNAL ORIGIN TOPOLOGY (Strip Vercel Internal Headers)
    // =========================================================================
    responseHeaders.delete('x-vercel-id');
    responseHeaders.delete('x-vercel-cache');
    responseHeaders.delete('x-vercel-execution-region');
    responseHeaders.delete('x-matched-path');
    responseHeaders.delete('server');

    // =========================================================================
    // 8. PREVENT CACHE DESYNCHRONIZATION (Stale HTML vs. Rotated Vercel Assets)
    // =========================================================================
    const contentType = responseHeaders.get('content-type') || '';
    const isHtml = contentType.includes('text/html');
    const isStaticHashedAsset = pathname.startsWith('/_next/static/') || pathname.startsWith('/assets/');

    if (isHtml) {
      // HTML MUST NOT be aggressively cached at edge CDN across deployments!
      // This prevents white-screen crashes caused by old HTML pointing to rotated JS hashes.
      responseHeaders.set('Cache-Control', 'public, max-age=0, must-revalidate');
      responseHeaders.set('CDN-Cache-Control', 'public, max-age=0, must-revalidate');
      responseHeaders.set('Cloudflare-CDN-Cache-Control', 'public, max-age=0, must-revalidate');
    } else if (isStaticHashedAsset) {
      // Immutable hashed chunks are safely cached for 1 year
      responseHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');
    }

    // Parameterized search URLs: ensure noindex on filters and search queries
    if (url.searchParams.has('q') || url.searchParams.has('category') || url.searchParams.has('city')) {
      responseHeaders.set('X-Robots-Tag', 'noindex, follow');
    }

    // =========================================================================
    // 9. UNIFIED ENTERPRISE HTTP SECURITY HEADERS
    // =========================================================================
    responseHeaders.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    responseHeaders.set('X-Content-Type-Options', 'nosniff');
    responseHeaders.set('X-Frame-Options', 'SAMEORIGIN');
    responseHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    responseHeaders.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), browsing-topics=()');
    
    // Content-Security-Policy: Allow trusted APIs (Supabase, Cloudflare R2, Google Analytics/Ads, Razorpay)
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://checkout.razorpay.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https: https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev https://ecwaqfsjajeidhslybdi.supabase.co https://images.unsplash.com",
      "media-src 'self' blob: https: https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev https://customer-placeholder.cloudflarestream.com",
      "connect-src 'self' https://ecwaqfsjajeidhslybdi.supabase.co https://api.groq.com https://www.google-analytics.com https://api.razorpay.com wss://ecwaqfsjajeidhslybdi.supabase.co",
      "frame-src 'self' https://api.razorpay.com https://www.youtube.com",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; ');
    responseHeaders.set('Content-Security-Policy', csp);

    return new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers: responseHeaders,
    });
  },
};
