/**
 * MAGNEVENTS CLOUDFLARE WORKER EDGE SEO & CRAWLER ACCELERATION ENGINE
 * File: src/worker/edgeSeoAndCrawlerEngine.ts
 * 
 * Provides:
 * 1. Crawler Detection (Googlebot, Bingbot, YandexBot, DuckDuckBot, etc.)
 * 2. 301 Canonical URL Enforcement (www, https, lowercase, no trailing slash, space/UUID slug cleanup)
 * 3. Edge HTMLRewriter for SSR Title, Meta Description, Canonical Tag, and JSON-LD Schema Injection
 * 4. True HTTP 404 & Soft 404 Prevention with noindex headers
 * 5. Edge In-Memory / KV Caching with ETag generation and 304 Not Modified validation (< 80ms TTFB)
 * 6. Origin boundary security and real client IP propagation
 */

import { MASTER_OCCASIONS, getOccasionBySlug } from '../data/masterOccasionTaxonomy';
import {
  CANONICAL_BASE_URL,
  generateCanonicalUrl,
  normalizePrefixVariant,
  buildBreadcrumbSchema,
  buildServiceSchema,
  buildFAQSchema,
  buildEntertainmentBusinessSchema
} from '../utils/urlAndSeoEngine';

export interface Env {
  ORIGIN_VERIFY_SECRET?: string;
  VERCEL_ORIGIN_HOST?: string;
  CANONICAL_HOST?: string;
  SEO_CACHE_KV?: KVNamespace;
}

// Known search engine bot user agent signatures
const SEARCH_ENGINE_BOT_PATTERNS = [
  /googlebot/i,
  /bingbot/i,
  /yandexbot/i,
  /duckduckbot/i,
  /baiduspider/i,
  /slurp/i,
  /applebot/i,
  /facebookexternalhit/i,
  /twitterbot/i,
  /linkedinbot/i,
  /embedly/i,
  /quora link preview/i,
  /showyoubot/i,
  /outbrain/i,
  /pinterest\/0\./i,
  /developers\.google\.com\/\+\/web\/snippet/i
];

export function isSearchEngineCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return SEARCH_ENGINE_BOT_PATTERNS.some(pattern => pattern.test(userAgent));
}

// Simple in-memory response cache for edge worker isolate (sub-10ms hits)
const edgeMemoryCache = new Map<string, { body: string; headers: Record<string, string>; etag: string; expiry: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 4; // 4 Hours

/**
 * Generates a fast hash / ETag for response bodies
 */
async function generateETag(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return `"${hashHex.slice(0, 24)}"`;
}

/**
 * Edge HTMLRewriter Handler to inject/replace SEO elements
 */
class EdgeSeoHeadInjector {
  private title: string;
  private description: string;
  private canonicalUrl: string;
  private jsonLdSchemas: any[];

  constructor(title: string, description: string, canonicalUrl: string, jsonLdSchemas: any[] = []) {
    this.title = title;
    this.description = description;
    this.canonicalUrl = canonicalUrl;
    this.jsonLdSchemas = jsonLdSchemas;
  }

  element(element: Element) {
    // Inject custom elements into <head>
    const injectionHtml = `
  <title>${this.title}</title>
  <meta name="description" content="${this.description}" />
  <link rel="canonical" href="${this.canonicalUrl}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta property="og:title" content="${this.title}" />
  <meta property="og:description" content="${this.description}" />
  <meta property="og:url" content="${this.canonicalUrl}" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${this.title}" />
  <meta name="twitter:description" content="${this.description}" />
  ${this.jsonLdSchemas.map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n  ')}
    `.trim();

    element.prepend(injectionHtml, { html: true });
  }
}

/**
 * Removes duplicate pre-existing title and meta elements in original HTML
 */
class TagCleaner {
  element(element: Element) {
    element.remove();
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const pathname = url.pathname;
    const userAgent = request.headers.get('user-agent') || '';
    const isCrawler = isSearchEngineCrawler(userAgent);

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
    // 2. CANONICAL PROTOCOL & DOMAIN ENFORCEMENT (301)
    // =========================================================================
    const canonicalHost = env.CANONICAL_HOST || 'www.magnevents.in';
    const isHttp = url.protocol === 'http:';
    const isNonWww = host === 'magnevents.in';

    if (isHttp || isNonWww) {
      url.protocol = 'https:';
      url.hostname = canonicalHost;
      return Response.redirect(url.toString(), 301);
    }

    // =========================================================================
    // 3. TRAILING SLASH STRIPPING (301)
    // =========================================================================
    if (pathname.length > 1 && pathname.endsWith('/')) {
      url.pathname = pathname.slice(0, -1);
      return Response.redirect(url.toString(), 301);
    }

    // =========================================================================
    // 4. ARTIST SLUG NORMALIZATION (Fix raw spaces & UUIDs)
    // =========================================================================
    if (pathname.startsWith('/artist/')) {
      const rawSlug = pathname.slice('/artist/'.length);
      const decoded = decodeURIComponent(rawSlug).trim();

      // Check if slug contains uppercase letters, spaces, or raw UUIDs
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded);
      if (isUUID) {
        // Raw UUID accessed directly -> Redirect to /artists directory with 301
        url.pathname = '/artists';
        return Response.redirect(url.toString(), 301);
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
    // 5. CRAWLER TRACKING PARAMETER STRIPPING (301 for bots)
    // =========================================================================
    if (isCrawler && url.search) {
      const canonicalClean = generateCanonicalUrl(pathname);
      if (canonicalClean !== url.toString()) {
        return Response.redirect(canonicalClean, 301);
      }
    }

    // =========================================================================
    // 6. EDGE IN-MEMORY / ETAG CACHE LOOKUP (For fast crawler TTFB < 80ms)
    // =========================================================================
    const cacheKey = `edge_seo:${url.pathname}`;
    const ifNoneMatch = request.headers.get('if-none-match');
    const cached = edgeMemoryCache.get(cacheKey);

    if (cached && Date.now() < cached.expiry) {
      if (ifNoneMatch && ifNoneMatch === cached.etag) {
        return new Response(null, {
          status: 304,
          headers: {
            'ETag': cached.etag,
            'Cache-Control': 'public, max-age=14400, stale-while-revalidate=86400',
            'X-Edge-Cache': 'HIT-304'
          }
        });
      }

      return new Response(cached.body, {
        status: 200,
        headers: {
          ...cached.headers,
          'ETag': cached.etag,
          'X-Edge-Cache': 'HIT'
        }
      });
    }

    // =========================================================================
    // 7. UPSTREAM FETCH TO VERCEL ORIGIN
    // =========================================================================
    const originHost = env.VERCEL_ORIGIN_HOST || 'magnivercel.vercel.app';
    const upstreamUrl = new URL(request.url);
    upstreamUrl.hostname = originHost;
    upstreamUrl.protocol = 'https:';

    const upstreamHeaders = new Headers(request.headers);
    if (env.ORIGIN_VERIFY_SECRET) {
      upstreamHeaders.set('x-origin-verify', env.ORIGIN_VERIFY_SECRET);
    }
    const clientIp = request.headers.get('cf-connecting-ip') || '';
    if (clientIp) {
      upstreamHeaders.set('x-forwarded-for', clientIp);
      upstreamHeaders.set('true-client-ip', clientIp);
    }
    upstreamHeaders.set('host', CANONICAL_BASE_URL.replace('https://', ''));

    const originResponse = await fetch(new Request(upstreamUrl.toString(), {
      method: request.method,
      headers: upstreamHeaders,
      body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : null,
      redirect: 'manual'
    }));

    // If origin issued a redirect, pass it through directly
    if ([301, 302, 307, 308].includes(originResponse.status)) {
      const loc = originResponse.headers.get('location') || '';
      return new Response(null, {
        status: originResponse.status,
        headers: {
          'Location': loc.replace(originHost, canonicalHost),
          'Cache-Control': 'no-cache'
        }
      });
    }

    // Handle True 404 (prevent Soft 404s)
    if (originResponse.status === 404) {
      return new Response(originResponse.body, {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store, max-age=0'
        }
      });
    }

    // Pass static assets and API routes straight through
    const contentType = originResponse.headers.get('content-type') || '';
    if (!contentType.includes('text/html') || pathname.startsWith('/_next/') || pathname.startsWith('/api/')) {
      return originResponse;
    }

    // =========================================================================
    // 8. DYNAMIC EDGE SSR METADATA & JSON-LD INJECTION VIA HTMLRewriter
    // =========================================================================
    const canonicalPageUrl = `${CANONICAL_BASE_URL}${pathname}`;
    let pageTitle = 'Book Verified Live Artists & DJs in India | Magnevents';
    let metaDescription = 'Book verified singers, live bands, and DJs across 1,063 Indian cities with 0% middleman fees and 100% Artist Arrival Guarantee.';
    const jsonLdSchemas: any[] = [];

    // Parse location slug (e.g. /wedding-singer-in-delhi, /house-party-singer-in-mumbai)
    const inMatch = pathname.match(/^\/([a-z0-9-]+)-in-([a-z0-9-]+)$/);
    if (inMatch) {
      const categorySlug = inMatch[1];
      const citySlug = inMatch[2];
      const cityName = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const categoryName = categorySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      pageTitle = `Book ${categoryName} in ${cityName} | Magnevents`;
      metaDescription = `Book top-rated ${categoryName.toLowerCase()} in ${cityName} starting from ₹5,999. Direct artist booking with 0% middleman fees and 100% Artist Arrival Guarantee.`;

      jsonLdSchemas.push(buildEntertainmentBusinessSchema(cityName));
      jsonLdSchemas.push(buildServiceSchema({
        category: categoryName,
        city: cityName,
        url: pathname
      }));
      jsonLdSchemas.push(buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: cityName, url: `/city/${citySlug}` },
        { name: `${categoryName} in ${cityName}`, url: pathname }
      ]));
    } else if (pathname.startsWith('/city/')) {
      const citySlug = pathname.slice('/city/'.length);
      const cityName = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      pageTitle = `Book Live Singers, DJs & Bands in ${cityName} | Magnevents`;
      metaDescription = `Discover and book top live music artists, wedding singers, and party DJs in ${cityName}. 100% verified performers with zero agency commission.`;

      jsonLdSchemas.push(buildEntertainmentBusinessSchema(cityName));
      jsonLdSchemas.push(buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: cityName, url: pathname }
      ]));
    } else if (pathname.startsWith('/artist/')) {
      const artistSlug = pathname.slice('/artist/'.length);
      const artistName = artistSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      pageTitle = `${artistName} - Book Live Singer & Band | Magnevents`;
      metaDescription = `Book ${artistName} directly for weddings, private parties, and corporate events with zero agency markup and 100% arrival guarantee.`;

      jsonLdSchemas.push(buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Artists', url: '/artists' },
        { name: artistName, url: pathname }
      ]));
    }

    // Apply HTMLRewriter transformation
    const rewriter = new HTMLRewriter()
      .on('title', new TagCleaner())
      .on('meta[name="description"]', new TagCleaner())
      .on('link[rel="canonical"]', new TagCleaner())
      .on('head', new EdgeSeoHeadInjector(pageTitle, metaDescription, canonicalPageUrl, jsonLdSchemas));

    const transformedResponse = rewriter.transform(originResponse);
    const transformedHtml = await transformedResponse.text();
    const etag = await generateETag(transformedHtml);

    const responseHeaders: Record<string, string> = {
      'Content-Type': 'text/html; charset=utf-8',
      'ETag': etag,
      'Cache-Control': 'public, max-age=14400, stale-while-revalidate=86400',
      'X-Edge-Rendered': 'Magnevents-SSR-Engine-v2',
      'X-Content-Type-Options': 'nosniff',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload'
    };

    // Cache in edge memory isolate
    edgeMemoryCache.set(cacheKey, {
      body: transformedHtml,
      headers: responseHeaders,
      etag,
      expiry: Date.now() + CACHE_TTL_MS
    });

    return new Response(transformedHtml, {
      status: 200,
      headers: responseHeaders
    });
  }
};
