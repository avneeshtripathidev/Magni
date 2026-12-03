import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

import robots from '../app/robots.js';
import {
  CRAWLER_CATALOG,
  PRIVATE_DISALLOW_PATHS,
} from '../lib/seo/crawlerConfig.js';
import {
  ENRICHED_CITIES_1063,
  ALL_STATES_LIST,
  getEnrichedCityBySlug,
  getStateBySlug,
  filterVerifiedArtistsForCity,
  getCityAuditSummary,
} from '../lib/seo/indianCitiesRegistry.js';
import {
  SEO_CATEGORIES,
  getSeoCategoryBySlug,
} from '../lib/seo/seoCategoriesRegistry.js';
import {
  escapeXml,
  buildSitemapXml,
  writeShardWithSplitAndGzip,
  PRESERVED_EXISTING_SHARDS,
} from '../lib/seo/sitemapBuilder.js';
import {
  parseXmlSitemapContent,
  validateAllSitemaps,
  validateRobotsTxtConfig,
  runFullSeoAudit,
  reviewCityEligibility,
} from '../lib/seo/seoAuditor.js';
import {
  authenticateSeoAdminRequest,
  createAdminSessionToken,
  verifyAdminSessionToken,
  verifySubmittedSecret,
  checkLoginFailureLimit,
  recordLoginFailure,
  __resetSeoAdminRateLimitsForTests,
  SEO_ADMIN_COOKIE_NAME,
} from '../lib/security/seoAdminAuth.mjs';

const PROJECT_ROOT = path.resolve(process.cwd());

test('1. Robots.txt supports traditional & AI search crawlers while blocking bulk scrapers and private routes', async () => {
  const report = await validateRobotsTxtConfig();
  assert.equal(report.valid, true, `Failing crawlers: ${JSON.stringify(report.failingCrawlers)}`);

  const config = robots();
  const agents = new Set(
    config.rules.flatMap((r) => (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]))
  );

  for (const requiredUa of [
    'Googlebot',
    'Googlebot-Image',
    'Googlebot-News',
    'Bingbot',
    'DuckDuckBot',
    'YandexBot',
    'Baiduspider',
    'Applebot',
    'Slurp',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    'GoogleOther',
    'Meta-ExternalAgent',
    'Meta-ExternalFetcher',
    'Amazonbot',
    'Bytespider',
  ]) {
    assert.ok(agents.has(requiredUa), `Missing explicit robots rule for ${requiredUa}`);
  }

  // Bytespider must remain disallowed
  const bytespiderRule = config.rules.find((r) =>
    (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]).includes('Bytespider')
  );
  assert.ok(bytespiderRule?.disallow?.includes('/'), 'Bytespider should be disallowed sitewide');

  // Essential private routes must be blocked
  const wildcardRule = config.rules.find((r) => r.userAgent === '*');
  for (const priv of PRIVATE_DISALLOW_PATHS) {
    assert.ok(wildcardRule.disallow.includes(priv), `Missing Disallow rule for ${priv}`);
  }

  // Rendering CSS/JS assets must never be blocked
  assert.ok(!wildcardRule.disallow.includes('/_next/'));
  assert.ok(!wildcardRule.disallow.includes('/_next/static/'));

  // Sitemap index advertised
  assert.ok(config.sitemap.some((s) => s.endsWith('/sitemap.xml')));
});

test('2. 1,063 Indian Cities Registry has zero duplicate slugs and valid 36 States/UTs mapping', () => {
  const summary = getCityAuditSummary();
  assert.equal(summary.totalSourceCities, 1063);
  assert.equal(summary.uniqueVerifiedCities, 1063);
  assert.equal(summary.duplicateCount, 0);
  assert.equal(summary.statesAndUTsCount, 36);

  // Verify key requested major hubs resolve cleanly
  for (const majorSlug of ['delhi', 'mumbai', 'jaipur', 'lucknow', 'pune', 'bengaluru', 'hyderabad', 'kolkata']) {
    const city = getEnrichedCityBySlug(majorSlug);
    assert.ok(city, `Expected major city slug ${majorSlug} to resolve`);
    assert.ok(city.canonicalUrl.endsWith(`/artists/${city.slug}`));
    assert.ok(!city.canonicalUrl.endsWith('/'));
    assert.ok(getStateBySlug(city.stateSlug), `Missing state ${city.stateSlug} for ${city.name}`);
  }
});

test('3. All 16 Service Category slugs resolve cleanly with canonical URLs and no duplicates', () => {
  assert.ok(SEO_CATEGORIES.length >= 16);
  const seen = new Set();
  for (const cat of SEO_CATEGORIES) {
    assert.ok(!seen.has(cat.slug), `Duplicate category slug: ${cat.slug}`);
    seen.add(cat.slug);
    const resolved = getSeoCategoryBySlug(cat.slug);
    assert.equal(resolved.slug, cat.slug);
    assert.ok(!resolved.slug.endsWith('/'));
  }
});

test('4. City inventory filter prevents thin / empty programmatic city x category pages from false indexing', () => {
  const samplePool = [
    { public_alias: 'Test Singer', city: 'Mumbai', category: 'Singer', genres: ['Bollywood'], active: true },
  ];
  const mumbai = getEnrichedCityBySlug('mumbai');
  const mumbaiInv = filterVerifiedArtistsForCity(mumbai, samplePool);
  assert.equal(mumbaiInv.servingCount >= 1, true);
  assert.ok(mumbaiInv.availableCategories.length >= 1);

  // A remote town far from Mumbai should have zero local matches in this 1-artist sample pool,
  // yet remain indexable with honest touring fallback performers from regional hubs.
  const remoteTown = ENRICHED_CITIES_1063.find((c) => c.slug === 'tawang');
  assert.ok(remoteTown, 'Expected tawang in 1063 cities registry');
  const remoteInv = filterVerifiedArtistsForCity(remoteTown, samplePool);
  assert.equal(remoteInv.servingCount, 0);
  assert.equal(remoteInv.localInventoryEligible, false);
  assert.equal(remoteInv.indexingEligible, true);
  assert.ok(remoteInv.touringFallbackArtists.length >= 1);
});

test('5. XML escaping and well-formed XML validation catch unescaped ampersands and oversized sitemaps', () => {
  const escaped = escapeXml('https://www.magnevents.in/artists/djs?a=1&b="2"<3>\'4\'');
  assert.ok(!escaped.includes('&b='));
  assert.ok(escaped.includes('&amp;'));
  assert.ok(escaped.includes('&quot;'));
  assert.ok(escaped.includes('&lt;'));
  assert.ok(escaped.includes('&gt;'));
  assert.ok(escaped.includes('&apos;'));

  const validXml = buildSitemapXml([
    { url: 'https://www.magnevents.in/artists/delhi', lastModified: '2026-12-03', changeFrequency: 'daily', priority: 0.9 },
  ]);
  const parsedValid = parseXmlSitemapContent(validXml);
  assert.equal(parsedValid.valid, true);
  assert.equal(parsedValid.urls.length, 1);

  const brokenXml = '<?xml version="1.0"?><urlset><url><loc>https://www.magnevents.in/a&b</loc></url></urlset>';
  const parsedBroken = parseXmlSitemapContent(brokenXml);
  assert.equal(parsedBroken.valid, false);
  assert.ok(parsedBroken.errors.some((e) => e.includes('unescaped')));
});

test('6. Sitemap splitter enforces 50,000 URL limit and generates valid .xml.gz companions', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgv-sitemap-split-'));
  try {
    const outDir = path.join(tmpDir, 'out');
    const persistDir = path.join(tmpDir, 'persist');
    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(persistDir, { recursive: true });

    const entries = [];
    for (let i = 0; i < 50005; i += 1) {
      entries.push({
        url: `https://www.magnevents.in/artists/city-${i}`,
        lastModified: '2026-12-03',
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }

    const shards = writeShardWithSplitAndGzip({
      baseFileName: 'test-big.xml',
      entries,
      outDir,
      persistentDir: persistDir,
      baseUrl: 'https://www.magnevents.in',
      defaultLastMod: '2026-12-03',
    });

    assert.equal(shards.length, 2, 'Expected 50,005 URLs to split into 2 sitemap parts');
    assert.equal(shards[0].urlCount, 50000);
    assert.equal(shards[1].urlCount, 5);
    assert.equal(shards[0].fileName, 'test-big.xml');
    assert.equal(shards[1].fileName, 'test-big-2.xml');

    const gzBytes = fs.readFileSync(path.join(outDir, 'test-big-2.xml.gz'));
    const unzipped = zlib.gunzipSync(gzBytes).toString('utf8');
    const parsedPart2 = parseXmlSitemapContent(unzipped);
    assert.equal(parsedPart2.valid, true);
    assert.equal(parsedPart2.urls.length, 5);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('7. Generated XML sitemaps preserve ALL 6 legacy shards, add all new shards, and contain zero private/invalid URLs', () => {
  const report = validateAllSitemaps({ projectRoot: PROJECT_ROOT });
  assert.equal(report.valid, true, `Sitemap validation errors: ${JSON.stringify(report.errors)}`);
  assert.equal(report.invalidUrls.length, 0);

  // Zero-deletion verification: all 6 preserved shards present and non-empty
  for (const legacyShardPath of PRESERVED_EXISTING_SHARDS) {
    const match = report.filesChecked.find((f) => f.file === legacyShardPath);
    assert.ok(match, `Missing preserved shard ${legacyShardPath}`);
    assert.ok(match.urlCount > 0, `Preserved shard ${legacyShardPath} became empty`);
    assert.equal(match.valid, true);
  }

  // All required new additive shards present
  for (const newShard of [
    'static.xml',
    'cities.xml',
    'states.xml',
    'categories.xml',
    'artists.xml',
    'services.xml',
    'blog.xml',
    'location-categories.xml',
  ]) {
    const match = report.filesChecked.find((f) => f.file === `/sitemaps/${newShard}`);
    assert.ok(match, `Missing new additive shard ${newShard}`);
    assert.equal(match.gzipAvailable, true, `Missing .gz companion for ${newShard}`);
    assert.equal(match.valid, true);
  }

  // All 1,063 Indian cities included in cities.xml cleanly
  const citiesShard = report.filesChecked.find((f) => f.file === '/sitemaps/cities.xml');
  assert.equal(citiesShard?.urlCount, 1063);

  // Master index includes preserved + additive URLs (> 10,000 preserved + 1,063 cities)
  assert.ok(report.preservedUrlCount >= 10000);
  assert.ok(report.additiveUrlCount >= 1063);
});

test('8. Full SEO Auditor confirms all 1,063 cities, 0 duplicate canonicals, and 0 broken internal links', async () => {
  const audit = await runFullSeoAudit({ projectRoot: PROJECT_ROOT });
  assert.equal(audit.overview.totalRegisteredCities, 1063);
  assert.equal(audit.overview.totalStates, 36);
  assert.equal(audit.overview.duplicateCitySlugsFound, 0);
  assert.equal(audit.overview.duplicateCanonicalCount, 0);
  assert.equal(audit.overview.duplicateTitleCount, 0);
  assert.equal(audit.overview.brokenInternalLinkCount, 0);
  assert.equal(audit.overview.invalidSitemapUrlCount, 0);
  assert.equal(audit.overview.robotsValidationStatus, 'VALID');
  assert.equal(audit.overview.sitemapValidationStatus, 'VALID');
  assert.equal(audit.overview.totalEligibleCityPages, 1063);

  const cityReview = await reviewCityEligibility({ eligibility: 'indexable', page: 1, pageSize: 10 });
  assert.equal(cityReview.totalMatching, 1063);
  assert.ok(cityReview.items.every((i) => i.indexingEligible === true));
});

test('9. Admin SEO auth fails closed unauthenticated, validates HMAC cookies, and enforces login rate limits', () => {
  __resetSeoAdminRateLimitsForTests();
  const prevSecret = process.env.SEO_ADMIN_SECRET;
  const prevPassword = process.env.SEO_ADMIN_PASSWORD;
  process.env.SEO_ADMIN_SECRET = 'test-hmac-signing-key-2026';
  process.env.SEO_ADMIN_PASSWORD = 'super-secure-admin-password-test';

  try {
    // Unauthenticated request rejected
    const unauthReq = { headers: new Headers() };
    assert.equal(authenticateSeoAdminRequest(unauthReq).authenticated, false);

    // Wrong password rejected
    assert.equal(verifySubmittedSecret('wrong-password'), false);
    assert.equal(verifySubmittedSecret('super-secure-admin-password-test'), true);

    // Valid token + cookie round-trip
    const token = createAdminSessionToken('seo-admin');
    assert.ok(token);
    assert.ok(verifyAdminSessionToken(token));
    assert.equal(verifyAdminSessionToken(`${token}tampered`), null);

    const cookieReq = {
      headers: new Headers({ cookie: `${SEO_ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}` }),
    };
    assert.equal(authenticateSeoAdminRequest(cookieReq).authenticated, true);

    // Bearer secret auth works for server automation
    const bearerReq = {
      headers: new Headers({ authorization: 'Bearer super-secure-admin-password-test' }),
    };
    assert.equal(authenticateSeoAdminRequest(bearerReq).authenticated, true);

    // Brute force failure lockout works
    const testIp = '198.51.100.77';
    assert.equal(checkLoginFailureLimit(testIp), true);
    for (let i = 0; i < 6; i += 1) recordLoginFailure(testIp);
    assert.equal(checkLoginFailureLimit(testIp), false);
  } finally {
    __resetSeoAdminRateLimitsForTests();
    if (prevSecret === undefined) delete process.env.SEO_ADMIN_SECRET;
    else process.env.SEO_ADMIN_SECRET = prevSecret;
    if (prevPassword === undefined) delete process.env.SEO_ADMIN_PASSWORD;
    else process.env.SEO_ADMIN_PASSWORD = prevPassword;
  }
});

test('10. Source verification of JSON-LD schemas (MusicGroup/Person/Organization/WebSite/BreadcrumbList), noindex internal UI, and mobile viewport', () => {
  const artistLayoutSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/artist/[id]/layout.jsx'), 'utf8');
  assert.ok(artistLayoutSrc.includes("'MusicGroup'"));
  assert.ok(artistLayoutSrc.includes("'Person'"));
  assert.ok(artistLayoutSrc.includes('BreadcrumbList'));

  const rootLayoutSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/layout.jsx'), 'utf8');
  assert.ok(rootLayoutSrc.includes('WebSite'));
  assert.ok(rootLayoutSrc.includes('Organization'));
  assert.ok(rootLayoutSrc.includes('width: \'device-width\''));

  const seoViewSrc = fs.readFileSync(
    path.join(PROJECT_ROOT, 'app/components/seo/ArtistSeoDirectoryView.jsx'),
    'utf8'
  );
  assert.ok(seoViewSrc.includes('application/ld+json'));
  assert.ok(seoViewSrc.includes('aria-label="Breadcrumb"'));

  const cityRouteSrc = fs.readFileSync(
    path.join(PROJECT_ROOT, 'app/artists/[slug]/page.jsx'),
    'utf8'
  );
  assert.ok(cityRouteSrc.includes('BreadcrumbList'));
  assert.ok(cityRouteSrc.includes('FAQPage'));
  assert.ok(cityRouteSrc.includes("'Service'"));

  const internalPageSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/internal/seo-crawler/page.jsx'), 'utf8');
  assert.ok(internalPageSrc.includes('index: false'));
  assert.ok(internalPageSrc.includes('follow: false'));

  // GSC 404 prevention: Footer legal links (/privacy & /terms) resolve cleanly
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'app/privacy/page.jsx')));
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'app/terms/page.jsx')));
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'app/register/event/layout.jsx')));
});

test('11. GSC Indexing Integrity: Zero internal redirect links, zero inherited root canonicals, valid logo asset, and ampersand normalization', async () => {
  const { parseLocationSlug, normalizePrefixSlug, MAJOR_CITIES_SET } = await import('../app/utils/seoUrlParser.js');

  // 1. Root layout must NOT force homepage canonical onto 404 / noindex child routes
  const rootLayoutSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/layout.jsx'), 'utf8');
  assert.ok(!/alternates\s*:\s*\{\s*canonical\s*:/.test(rootLayoutSrc), 'Root app/layout.jsx must not hardcode canonical');

  // 2. Public logo asset exists and programmatic location schema points to valid logo
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'public/logo.png')), 'public/logo.png must exist');
  const locPageSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/[location_slug]/page.jsx'), 'utf8');
  assert.ok(locPageSrc.includes('/icon-512.png'));

  // 3. No internal links point to redirecting prefixes, /contact, or un-aliased duplicate city hubs
  const seoCardsSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/components/home/SeoCardsSection.jsx'), 'utf8');
  for (const legacyPref of ['/live-singer-in-', '/book-singer-in-', '/hire-singer-in-', '/book-dj-in-', '/book-live-band-in-']) {
    assert.ok(!seoCardsSrc.includes(legacyPref), `SeoCardsSection.jsx must not link to redirecting prefix ${legacyPref}`);
  }
  const homeSeoSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/components/home/HomeSeoSections.jsx'), 'utf8');
  assert.ok(!homeSeoSrc.includes("slug: 'bangalore'"));
  assert.ok(!homeSeoSrc.includes("slug: 'gurgaon'"));

  const blogDataSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'app/blog-post/data.js'), 'utf8');
  assert.ok(!blogDataSrc.includes('](/contact)'), 'blog-post/data.js must not link to redirecting /contact');

  // 4. Ampersand URLs normalize cleanly in 1 hop without infinite loop; Tier-2 SeoCards cities are valid
  const parsedAmp = parseLocationSlug('jazz-%26-carol-band-for-christmas-party-in-mumbai');
  assert.equal(parsedAmp.slug, 'jazz-and-carol-band-for-christmas-party-in-mumbai');
  assert.equal(normalizePrefixSlug('jazz-%26-carol-band-for-christmas-party-in-mumbai'), 'jazz-and-carol-band-for-christmas-party-in-mumbai');
  assert.equal(MAJOR_CITIES_SET.has('ambernath'), true);

  // 5. Seasonal sitemap & core sitemap contain zero &amp; URL segments or legacy redirecting blog links
  const seasonalXml = fs.readFileSync(path.join(PROJECT_ROOT, 'public/sitemaps/sitemap-seasonal-festivals.xml'), 'utf8');
  assert.ok(!seasonalXml.includes('&amp;'), 'Seasonal sitemap must not emit &amp; in URL paths');
  assert.ok(seasonalXml.includes('/jazz-and-carol-band-for-christmas-party-in-mumbai'));
  const coreXml = fs.readFileSync(path.join(PROJECT_ROOT, 'public/sitemaps/sitemap-core.xml'), 'utf8');
  assert.ok(!coreXml.includes('how-to-hire-live-band-wedding-india'));
});
