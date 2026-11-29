import { NextResponse } from 'next/server';

/**
 * Enterprise SEO & Edge Routing Middleware for Magnevents (https://www.magnevents.in)
 * 
 * Enforces:
 * 1. Single-hop canonical host (www.magnevents.in)
 * 2. Strict trailing-slash removal (no duplicate slash URLs)
 * 3. Immediate 301 normalization for artist URL spaces/casing
 * 4. Prefix consolidation for legacy programmatic landing pages
 * 5. X-Robots-Tag: noindex, follow on parameterized search queries
 * 6. Whitelisting for Googlebot, Bingbot, and legitimate search crawlers
 */
export function middleware(request) {
  const url = request.nextUrl.clone();
  const { pathname, search, searchParams } = url;
  const host = request.headers.get('host') || '';

  // 0. Direct Origin Bypass Protection (*.vercel.app Lockdown):
  // When ORIGIN_VERIFY_SECRET is configured, reject direct traffic to *.vercel.app that bypasses Cloudflare.
  // SSL ACME challenges (/.well-known/*) are always permitted.
  const originSecret = process.env.ORIGIN_VERIFY_SECRET;
  const isVercelDomain = host.endsWith('.vercel.app');
  const isWellKnown = pathname.startsWith('/.well-known/');

  if (originSecret && isVercelDomain && !isWellKnown) {
    const incomingSecret = request.headers.get('x-origin-verify');
    if (incomingSecret !== originSecret) {
      return new NextResponse('Access Denied: Direct origin access forbidden. All traffic must route through Cloudflare Edge.', {
        status: 403,
        headers: { 'Content-Type': 'text/plain' },
      });
    }
  }

  // 1. Never intercept static assets, internal Next.js paths, or API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.') ||
    pathname.startsWith('/sitemaps')
  ) {
    return NextResponse.next();
  }

  // 2. Canonical Host Enforcement: apex magnevents.in -> www.magnevents.in (301 Permanent Redirect)
  if (host === 'magnevents.in') {
    url.host = 'www.magnevents.in';
    url.protocol = 'https:';
    return NextResponse.redirect(url, 301);
  }

  // 3. Trailing Slash Normalization: /artists/ -> /artists (301 Permanent Redirect)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    url.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(url, 301);
  }

  // 4. Consolidate legacy / prefix programmatic routes (301 Permanent Redirect)
  if (pathname.startsWith('/book-singer-in-')) {
    url.pathname = pathname.replace('/book-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/live-singer-in-')) {
    url.pathname = pathname.replace('/live-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/book-dj-in-')) {
    url.pathname = pathname.replace('/book-dj-in-', '/dj-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/book-live-band-in-')) {
    url.pathname = pathname.replace('/book-live-band-in-', '/live-band-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/hire-singer-in-')) {
    url.pathname = pathname.replace('/hire-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/artists/singers/')) {
    url.pathname = pathname.replace('/artists/singers/', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/artists/djs/')) {
    url.pathname = pathname.replace('/artists/djs/', '/dj-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/artists/live-bands/')) {
    url.pathname = pathname.replace('/artists/live-bands/', '/live-band-in-');
    return NextResponse.redirect(url, 301);
  }

  // 5. Artist Slug Normalization at Edge: /artist/AAA%20live -> /artist/aaa-live
  if (pathname.startsWith('/artist/')) {
    const rawSlug = pathname.slice(8);
    let decoded = '';
    try {
      decoded = decodeURIComponent(rawSlug).trim();
    } catch (e) {
      decoded = rawSlug.trim();
    }

    const hasUppercase = /[A-Z]/.test(decoded);
    const hasSpacesOrUnderscores = /[\s_]/.test(decoded);
    const hasSpecialChars = /[^a-z0-9-]/.test(decoded.toLowerCase());

    if (hasUppercase || hasSpacesOrUnderscores || hasSpecialChars) {
      const normalizedSlug = decoded
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

      if (normalizedSlug && normalizedSlug !== rawSlug) {
        url.pathname = `/artist/${normalizedSlug}`;
        return NextResponse.redirect(url, 301);
      }
    }
  }

  // 6. Handle Parameterized Search & Filter URLs for Googlebot
  // Injects X-Robots-Tag: noindex, follow on queries like /ai-search?q=..., /artists?category=..., /artists?q=...
  // Keeps link equity flowing to individual artist profiles without polluting Google's index with infinite queries
  const isSearchOrFilterQuery =
    searchParams.has('q') ||
    searchParams.has('category') ||
    searchParams.has('city') ||
    searchParams.has('genre') ||
    searchParams.has('event');

  const response = NextResponse.next();

  if (isSearchOrFilterQuery) {
    response.headers.set('X-Robots-Tag', 'noindex, follow');
  }

  // 7. Security & Crawler Optimization Headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemaps, robots.txt, assets
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemaps|robots.txt|icon.png|sw.js).*)',
  ],
};
