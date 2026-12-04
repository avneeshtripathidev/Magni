import { NextResponse } from 'next/server';
import { resolveAdKeywordToRoute, parseLocationSlug } from './app/utils/seoUrlParser.js';
import { getEnrichedCityBySlug } from './lib/seo/indianCitiesRegistry.js';
import { getSeoCategoryBySlug } from './lib/seo/seoCategoriesRegistry.js';

const EXPLOIT_PROBE_REGEX = /(\.php|\.asp|\.aspx|\.jsp|\.cgi|\.env|\.sql|\.bak|\.git|\/wp-admin|\/wp-login|\/wp-content|\/wp-includes|\/xmlrpc|\/phpmyadmin|\/apple-app-site-association|\/autodiscover|\/cgi-bin|\/vendor\/|\/_profiler|\/actuator)/i;

function mapLegacyArtistCategory(rawCategory) {
  const cat = (rawCategory || '').toLowerCase();
  if (cat.includes('dj')) return 'dj';
  if (cat.includes('band')) return 'live-band';
  if (cat.includes('comedian') || cat.includes('standup')) return 'comedian';
  if (cat.includes('magician')) return 'magician';
  if (cat.includes('anchor') || cat.includes('emcee')) return 'anchor';
  if (cat.includes('instrumentalist') || cat.includes('guitarist') || cat.includes('violinist')) return 'musician';
  return 'singer';
}

async function resolveLegacyArtistRedirectEdge(rawSegment) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey || !rawSegment) return null;

  const norm = rawSegment
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  if (!norm) return null;

  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSegment);
  const numMatch = rawSegment.match(/^(\d+)$/) || rawSegment.match(/^artist[-_\s]?(\d+)$/i) || rawSegment.match(/[-_\s](\d+)$/);
  let filter = '';
  if (isUUID) {
    filter = `id=eq.${encodeURIComponent(rawSegment)}`;
  } else if (numMatch) {
    filter = `artist_no=eq.${encodeURIComponent(numMatch[1])}`;
  } else if (norm === 'bollywood') {
    filter = 'artist_no=eq.31';
  } else {
    filter = `or=${encodeURIComponent(`(slug.eq.${norm},public_code.ilike.${norm})`)}`;
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/artists?select=public_slug&is_live=eq.true&${filter}&order=created_at.asc&limit=1`,
      {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        signal: AbortSignal.timeout(1200),
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const target = Array.isArray(rows) && rows[0]?.public_slug ? String(rows[0].public_slug).trim().toLowerCase() : null;
    return target && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(target) ? target : null;
  } catch {
    return null;
  }
}

/**
 * Enterprise SEO & Edge Routing Middleware for Magnevents (https://www.magnevents.in)
 * 
 * Enforces:
 * 1. Early Edge rejection for vulnerability probes & aggressive SEO scrapers (0ms Fluid Compute CPU)
 * 2. Single-hop canonical host (www.magnevents.in)
 * 3. Strict trailing-slash removal (no duplicate slash URLs)
 * 4. Immediate 301 normalization for artist URL spaces/casing
 * 5. Prefix consolidation for legacy programmatic landing pages
 * 6. X-Robots-Tag: noindex, follow on parameterized search queries
 * 7. Whitelisting for Googlebot, Bingbot, and legitimate search crawlers
 */
export async function middleware(request) {
  const { pathname, searchParams } = request.nextUrl;
  const host = request.headers.get('host') || '';
  const userAgent = request.headers.get('user-agent') || '';

  // 0a. Instant drop for CMS exploit probes (zero impact on SEO, auth, OTP, bookings, or search)
  if (!pathname.startsWith('/_next') && EXPLOIT_PROBE_REGEX.test(pathname)) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400' },
    });
  }

  // Note: Multi-signal bot detection & bot-only progressive throttling live in Nginx
  // (`nginx/bot-protection.conf` + `scripts/sync-verified-crawlers.mjs`), keeping legitimate
  // Googlebot, Bingbot, normal users, OTP, auth, bookings, and AI search 100% unrestricted.

  // 1. Never intercept static assets, internal Next.js paths, or API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.') ||
    pathname.startsWith('/sitemaps')
  ) {
    return NextResponse.next();
  }

  // Lazy clone URL only if a redirect is required
  const cloneUrl = () => request.nextUrl.clone();

  // 2. Canonical Host Enforcement: apex magnevents.in -> www.magnevents.in (301 Permanent Redirect)
  if (host === 'magnevents.in') {
    const url = cloneUrl();
    url.host = 'www.magnevents.in';
    url.protocol = 'https:';
    return NextResponse.redirect(url, 301);
  }

  // 3. Trailing Slash Normalization: /artists/ -> /artists (301 Permanent Redirect)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const url = cloneUrl();
    url.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(url, 301);
  }

  // 3b. Dynamic Google Ads Keyword Routing with Clean URL Preservation:
  // If a Google Ads visitor clicks e.g. /singer-in-delhi?utm_term=singer+in+gurgaon&gclid=...
  // store all ad attribution/IDs in a cookie (magnevents_ad_ctx) and 302-redirect to the clean main link (/singer-in-gurgaon).
  const isPrefetch = request.headers.get('next-router-prefetch') === '1' || request.headers.get('purpose') === 'prefetch';
  const isBotUA = /bot|crawler|spider|slurp|adsbot/i.test(userAgent);
  const rawUtmTerm = searchParams.get('utm_term') || searchParams.get('keyword') || '';
  const hasPaidSignal = Boolean(
    searchParams.has('gclid') ||
    searchParams.has('gbraid') ||
    searchParams.has('wbraid') ||
    searchParams.has('gad_source') ||
    /^(cpc|ppc|paid|google_ad|paidsearch|ad)$/i.test(searchParams.get('utm_medium') || '')
  );
  const isRoutableLanding = (
    pathname === '/' ||
    pathname === '/artists' ||
    pathname.startsWith('/city/') ||
    pathname.includes('-in-')
  );

  if (rawUtmTerm && hasPaidSignal && isRoutableLanding && !isPrefetch && !isBotUA) {
    const resolvedPath = resolveAdKeywordToRoute(rawUtmTerm);
    if (resolvedPath && resolvedPath !== pathname) {
      const adCtx = {};
      const keysToKeep = [
        'gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid',
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'keyword'
      ];
      for (const k of keysToKeep) {
        const val = searchParams.get(k);
        if (val) adCtx[k] = val;
      }

      const targetUrl = cloneUrl();
      targetUrl.pathname = resolvedPath;
      targetUrl.search = '';

      const redirectRes = NextResponse.redirect(targetUrl, {
        status: 302,
        headers: { 'Cache-Control': 'private, no-store' },
      });
      redirectRes.cookies.set('magnevents_ad_ctx', JSON.stringify(adCtx), {
        path: '/',
        maxAge: 1800,
        sameSite: 'lax',
        httpOnly: false,
        secure: targetUrl.protocol === 'https:',
      });
      return redirectRes;
    }
  }

  // 4. Consolidate legacy / prefix & ampersand programmatic routes (301 Permanent Redirect)
  if (pathname.includes('&') || /%26/i.test(pathname)) {
    const url = cloneUrl();
    url.pathname = pathname.replace(/%26/gi, '-and-').replace(/&+/g, '-and-').replace(/-+/g, '-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/book-singer-in-')) {
    const url = cloneUrl();
    url.pathname = pathname.replace('/book-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/live-singer-in-')) {
    const url = cloneUrl();
    url.pathname = pathname.replace('/live-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/book-dj-in-')) {
    const url = cloneUrl();
    url.pathname = pathname.replace('/book-dj-in-', '/dj-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/book-live-band-in-')) {
    const url = cloneUrl();
    url.pathname = pathname.replace('/book-live-band-in-', '/live-band-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/hire-singer-in-')) {
    const url = cloneUrl();
    url.pathname = pathname.replace('/hire-singer-in-', '/singer-in-');
    return NextResponse.redirect(url, 301);
  }
  if (pathname.startsWith('/artists/')) {
    const parts = pathname.slice(9).split('/').filter(Boolean);
    if (parts.length === 2) {
      const seg1 = parts[0].toLowerCase();
      const seg2 = parts[1].toLowerCase();
      const isCombinedCityCategory = Boolean(getEnrichedCityBySlug(seg1) && getSeoCategoryBySlug(seg2));
      const isNewCategorySlugOnly = Boolean(getSeoCategoryBySlug(seg1) && !getEnrichedCityBySlug(seg2));
      if (isCombinedCityCategory || isNewCategorySlugOnly) {
        return NextResponse.next();
      }
      const targetCat = mapLegacyArtistCategory(seg1);
      const url = cloneUrl();
      url.pathname = `/${targetCat}-in-${seg2}`;
      return NextResponse.redirect(url, {
        status: 301,
        headers: { 'Cache-Control': 'public, max-age=86400' },
      });
    }
  }
  if (pathname.startsWith('/events/')) {
    const rawEventSlug = pathname.slice(8);
    if (rawEventSlug && !rawEventSlug.includes('/')) {
      const parsed = parseLocationSlug(rawEventSlug);
      if (parsed?.slug) {
        const url = cloneUrl();
        url.pathname = `/${parsed.slug}`;
        return NextResponse.redirect(url, {
          status: 301,
          headers: { 'Cache-Control': 'public, max-age=86400' },
        });
      }
    }
  }

  // 5. Artist Slug Normalization & Legacy 301 Redirects:
  // /artist/AAA%20live or /artist/abh-live -> 301 /artist/<public_slug>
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
    const looksLegacyPattern =
      hasUppercase ||
      hasSpacesOrUnderscores ||
      hasSpecialChars ||
      /-live$/i.test(decoded) ||
      /^\d+$/.test(decoded) ||
      /^artist[-_]?\d+$/i.test(decoded) ||
      decoded.toLowerCase() === 'bollywood' ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded) ||
      /^mgv-[a-z0-9]{4,8}$/i.test(decoded);

    if (looksLegacyPattern) {
      const resolvedPublicSlug = await resolveLegacyArtistRedirectEdge(decoded);
      if (resolvedPublicSlug && resolvedPublicSlug !== decoded) {
        const url = cloneUrl();
        url.pathname = `/artist/${resolvedPublicSlug}`;
        return NextResponse.redirect(url, 301);
      }

      if (hasUppercase || hasSpacesOrUnderscores || hasSpecialChars) {
        const normalizedSlug = decoded
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');

        if (normalizedSlug && normalizedSlug !== rawSlug) {
          const url = cloneUrl();
          url.pathname = `/artist/${normalizedSlug}`;
          return NextResponse.redirect(url, 301);
        }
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

  if (pathname.startsWith('/internal')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    response.headers.set('Cache-Control', 'no-store, private');
  } else if (pathname.startsWith('/register') || pathname.startsWith('/thank-you') || pathname.startsWith('/f/')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (isSearchOrFilterQuery) {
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
    '/((?!_next/static|_next/image|favicon.ico|sitemaps|robots.txt|sitemap.*|.*\\.(?:webp|png|jpg|jpeg|gif|svg|ico|mp4|woff|woff2|css|js|xml|txt|webmanifest|json)$).*)',
  ],
};
