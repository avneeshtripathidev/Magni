import { NextResponse } from 'next/server';
import { resolveAdKeywordToRoute, parseLocationSlug } from './app/utils/seoUrlParser.js';

const BLOCKED_SCRAPER_UA_REGEX = /AhrefsBot|SemrushBot|MJ12bot|DotBot|PetalBot|Bytespider|Amazonbot|DataForSeoBot|CCBot|Baiduspider|YandexBot|BLEXBot|Scrapy|python-requests|aiohttp|Go-http-client|libwww-perl|curl\/|wget\/|Diffbot|ImagesiftBot|Omgilibot|Timpibot|VelenPublicWebCrawler|Webzio-Extended/i;
const AI_BULK_CRAWLER_UA_REGEX = /GPTBot|ChatGPT-User|PerplexityBot|ClaudeBot|Claude-Web|anthropic-ai|OAI-SearchBot|meta-externalagent|FacebookBot/i;
const GENERAL_CRAWLER_UA_REGEX = /bot|crawler|spider|slurp|duckduckbot|applebot|bingbot|googlebot|yandex|baidu/i;
const PRIORITY_CRAWL_CITY_SLUGS = new Set([
  'delhi', 'new-delhi', 'delhi-ncr', 'noida', 'greater-noida', 'gurgaon', 'gurugram', 'faridabad', 'ghaziabad',
  'mumbai', 'navi-mumbai', 'thane', 'pune', 'pimpri-chinchwad', 'kalyan-dombivli', 'lonavala', 'alibaug',
  'bangalore', 'bengaluru', 'hyderabad', 'secunderabad', 'chennai', 'kolkata',
  'ahmedabad', 'gandhinagar', 'chandigarh', 'mohali', 'panchkula', 'zirakpur', 'jaipur', 'lucknow', 'bareilly',
  'goa', 'north-goa', 'south-goa', 'panaji', 'indore', 'bhopal', 'surat', 'nagpur', 'cuttack',
  'patna', 'varanasi', 'agra', 'kanpur', 'prayagraj', 'vadodara', 'rajkot', 'ludhiana', 'amritsar',
  'jalandhar', 'dehradun', 'ranchi', 'bhubaneswar', 'raipur', 'guwahati', 'kochi',
  'udaipur', 'jodhpur', 'pushkar', 'jaisalmer', 'mysore', 'mysuru', 'coimbatore', 'visakhapatnam'
]);
const EXPLOIT_PROBE_REGEX = /(\.php|\.asp|\.aspx|\.jsp|\.cgi|\.env|\.sql|\.bak|\.git|\/wp-admin|\/wp-login|\/wp-content|\/wp-includes|\/xmlrpc|\/phpmyadmin|\/apple-app-site-association|\/ads\.txt|\/security\.txt|\/autodiscover|\/cgi-bin|\/vendor\/|\/_profiler|\/actuator)/i;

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
export function middleware(request) {
  const { pathname, searchParams } = request.nextUrl;
  const host = request.headers.get('host') || '';
  const userAgent = request.headers.get('user-agent') || '';

  // 0a. Instant Edge drop for vulnerability scanners & CMS exploit probes (saves Fluid Compute SSR CPU)
  if (!pathname.startsWith('/_next') && EXPLOIT_PROBE_REGEX.test(pathname)) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400' },
    });
  }

  // 0b. Instant Edge block for aggressive non-search SEO scrapers & headless scripts
  if (userAgent && BLOCKED_SCRAPER_UA_REGEX.test(userAgent)) {
    return new NextResponse('Access Denied', {
      status: 403,
      headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400' },
    });
  }

  // 0b2. Keep core pages open for AI search while blocking bulk programmatic city crawls (prevents massive ISR write spikes)
  const isProgrammaticLongTail =
    pathname.includes('-in-') ||
    pathname.startsWith('/city/') ||
    pathname.startsWith('/events/') ||
    (pathname.startsWith('/artists/') && pathname.length > 9);
  if (isProgrammaticLongTail && userAgent && AI_BULK_CRAWLER_UA_REGEX.test(userAgent)) {
    return new NextResponse('Programmatic pages restricted for bulk AI crawlers', {
      status: 403,
      headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400' },
    });
  }

  // 0b3. Stop Tier-2/1063 small-town crawler loops at Edge (keeps Tier-1 metros & AdsBot/human browsers working cleanly)
  if (userAgent && GENERAL_CRAWLER_UA_REGEX.test(userAgent) && !/AdsBot-Google/i.test(userAgent)) {
    let townSlug = '';
    if (pathname.startsWith('/city/')) {
      townSlug = pathname.slice(6).split('/')[0].toLowerCase().trim();
    } else if (pathname.includes('-in-')) {
      const idx = pathname.lastIndexOf('-in-');
      if (idx > 0) townSlug = pathname.slice(idx + 4).split('/')[0].toLowerCase().trim();
    }
    if (townSlug && !PRIORITY_CRAWL_CITY_SLUGS.has(townSlug)) {
      return new NextResponse('Gone', {
        status: 410,
        headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400' },
      });
    }
  }

  // 0c. Direct Origin Bypass Protection (*.vercel.app Lockdown):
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

  // 4. Consolidate legacy / prefix programmatic routes (301 Permanent Redirect)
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
      const targetCat = mapLegacyArtistCategory(parts[0]);
      const targetCity = parts[1].toLowerCase();
      const url = cloneUrl();
      url.pathname = `/${targetCat}-in-${targetCity}`;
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
        const url = cloneUrl();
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
    '/((?!_next/static|_next/image|favicon.ico|sitemaps|robots.txt|sitemap.*|.*\\.(?:webp|png|jpg|jpeg|gif|svg|ico|mp4|woff|woff2|css|js|xml|txt|webmanifest|json)$).*)',
  ],
};
