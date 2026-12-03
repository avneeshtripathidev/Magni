import { NextResponse } from 'next/server';
import {
  authenticateSeoAdminRequest,
  buildAdminCookieHeader,
  checkLoginFailureLimit,
  checkManagementRateLimit,
  clearLoginFailures,
  createAdminSessionToken,
  getClientIpFromRequest,
  recordLoginFailure,
  verifySubmittedSecret,
} from '@/lib/security/seoAdminAuth.mjs';
import {
  getCachedAuditSummary,
  reviewCityEligibility,
  runFullSeoAudit,
  runSitemapGenerationAction,
  validateAllSitemaps,
  validateRobotsTxtConfig,
} from '@/lib/seo/seoAuditor.js';
import { ALL_STATES_LIST } from '@/lib/seo/indianCitiesRegistry.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function secureJson(data, status = 200, extraHeaders = {}) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      ...extraHeaders,
    },
  });
}

export async function GET(req) {
  const ip = getClientIpFromRequest(req);
  const rate = checkManagementRateLimit(ip);
  if (!rate.allowed) {
    return secureJson(
      { error: 'Rate limit exceeded for internal SEO management endpoint.' },
      429,
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  const auth = authenticateSeoAdminRequest(req);
  if (!auth.authenticated) {
    return secureJson(
      { authenticated: false, error: 'Unauthorized: Administrator credentials required.' },
      401
    );
  }

  try {
    const url = new URL(req.url);
    const mode = url.searchParams.get('mode') || 'overview';

    if (mode === 'cities') {
      const search = url.searchParams.get('search') || '';
      const stateSlug = url.searchParams.get('state') || '';
      const eligibility = url.searchParams.get('eligibility') || 'all';
      const page = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 25);

      const cityResult = await reviewCityEligibility({
        search,
        stateSlug,
        eligibility,
        page,
        pageSize,
      });

      return secureJson({
        authenticated: true,
        mode: 'cities',
        states: ALL_STATES_LIST.map((s) => ({ name: s.name, slug: s.slug, cityCount: s.cities.length })),
        ...cityResult,
      });
    }

    const cached = getCachedAuditSummary(process.cwd());
    const audit = cached.lastAudit || (await runFullSeoAudit({ projectRoot: process.cwd() }));

    return secureJson({
      authenticated: true,
      mode: 'overview',
      states: ALL_STATES_LIST.map((s) => ({ name: s.name, slug: s.slug, cityCount: s.cities.length })),
      audit,
      lastGeneration: cached.lastGeneration,
    });
  } catch (error) {
    console.error('[InternalSeoCrawlerAPI GET Error]:', error);
    return secureJson({ error: 'Internal SEO audit failure', details: error.message }, 500);
  }
}

export async function POST(req) {
  const ip = getClientIpFromRequest(req);
  const rate = checkManagementRateLimit(ip);
  if (!rate.allowed) {
    return secureJson(
      { error: 'Rate limit exceeded for internal SEO management endpoint.' },
      429,
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const action = String(body?.action || '').trim();

  if (action === 'logout') {
    return secureJson(
      { authenticated: false, loggedOut: true },
      200,
      { 'Set-Cookie': buildAdminCookieHeader('', { clear: true }) }
    );
  }

  if (action === 'login') {
    if (!checkLoginFailureLimit(ip)) {
      return secureJson(
        { authenticated: false, error: 'Too many failed attempts. Try again in 15 minutes.' },
        429,
        { 'Retry-After': '900' }
      );
    }

    const secret = body?.secret || body?.password || '';
    if (!verifySubmittedSecret(secret)) {
      recordLoginFailure(ip);
      return secureJson(
        { authenticated: false, error: 'Invalid administrator credentials.' },
        401
      );
    }

    clearLoginFailures(ip);
    const token = createAdminSessionToken('seo-admin');
    if (!token) {
      return secureJson(
        { authenticated: false, error: 'Server SEO admin secret is not configured.' },
        503
      );
    }

    const audit = await runFullSeoAudit({ projectRoot: process.cwd() });
    return secureJson(
      {
        authenticated: true,
        audit,
        states: ALL_STATES_LIST.map((s) => ({ name: s.name, slug: s.slug, cityCount: s.cities.length })),
      },
      200,
      { 'Set-Cookie': buildAdminCookieHeader(token) }
    );
  }

  // All management actions require authentication
  const auth = authenticateSeoAdminRequest(req);
  if (!auth.authenticated) {
    return secureJson(
      { authenticated: false, error: 'Unauthorized: Administrator session required.' },
      401
    );
  }

  try {
    const projectRoot = process.cwd();

    switch (action) {
      case 'generate_sitemap': {
        const generation = await runSitemapGenerationAction({ projectRoot });
        const audit = await runFullSeoAudit({ projectRoot });
        return secureJson({ success: true, action, generation, audit });
      }
      case 'validate_sitemap': {
        const sitemap = validateAllSitemaps({ projectRoot });
        return secureJson({ success: true, action, sitemap });
      }
      case 'validate_robots': {
        const robots = await validateRobotsTxtConfig();
        return secureJson({ success: true, action, robots });
      }
      case 'run_crawler_audit':
      case 'check_canonicals':
      case 'detect_duplicates':
      case 'identify_thin_content':
      case 'identify_broken_links':
      case 'export_report': {
        const audit = await runFullSeoAudit({ projectRoot });
        return secureJson({ success: true, action, audit });
      }
      case 'review_cities': {
        const cityResult = await reviewCityEligibility({
          search: body.search || '',
          stateSlug: body.stateSlug || '',
          eligibility: body.eligibility || 'all',
          page: Number(body.page || 1),
          pageSize: Number(body.pageSize || 25),
        });
        return secureJson({ success: true, action, ...cityResult });
      }
      default:
        return secureJson({ error: `Unsupported action: ${action || 'none'}` }, 400);
    }
  } catch (error) {
    console.error('[InternalSeoCrawlerAPI POST Error]:', error);
    return secureJson({ error: 'SEO management operation failed', details: error.message }, 500);
  }
}
