import fs from 'fs';
import path from 'path';
import {
  CRAWLER_CATALOG,
  PRIVATE_DISALLOW_PATHS,
  LEGACY_EMPTY_SITEMAP_DISALLOWS,
  ALL_SITEMAP_RELATIVE_URLS,
} from './crawlerConfig.js';
import {
  ENRICHED_CITIES_1063,
  ALL_STATES_LIST,
  getCityAuditSummary,
  filterVerifiedArtistsForCity,
  getStateBySlug,
} from './indianCitiesRegistry.js';
import { SEO_CATEGORIES, getSeoCategoryBySlug } from './seoCategoriesRegistry.js';
import {
  generateAllSitemaps,
  PRESERVED_EXISTING_SHARDS,
  REDIRECTING_PATHS_EXCLUDE,
} from './sitemapBuilder.js';
import { getLiveArtistsPool } from '../../app/utils/fetchTopArtists.js';
import { getCanonicalArtistSlug } from '../../app/utils/nameFormatter.js';
import buildRobotsConfig from '../../app/robots.js';

const MAX_URLS_PER_SITEMAP = 50000;
const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;

function getDataSeoDir(projectRoot) {
  return path.join(projectRoot, 'data', 'seo');
}

function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function parseXmlSitemapContent(xmlContent) {
  if (!xmlContent || typeof xmlContent !== 'string') {
    return { valid: false, type: 'empty', urls: [], errors: ['Empty XML document'] };
  }

  const errors = [];
  const byteLength = Buffer.byteLength(xmlContent, 'utf8');
  if (byteLength > MAX_SITEMAP_BYTES) {
    errors.push(`Uncompressed size ${byteLength} bytes exceeds 50 MB limit`);
  }

  const isIndex = xmlContent.includes('<sitemapindex') && xmlContent.includes('</sitemapindex>');
  const isUrlSet = xmlContent.includes('<urlset') && xmlContent.includes('</urlset>');

  if (!xmlContent.trim().startsWith('<?xml')) {
    errors.push('Missing XML declaration header');
  }
  if (!isIndex && !isUrlSet) {
    errors.push('Missing balanced <urlset> or <sitemapindex> root element');
  }

  // Detect unescaped ampersands outside known entities
  const unescapedAmpMatch = xmlContent.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (unescapedAmpMatch && unescapedAmpMatch.length > 0) {
    errors.push(`Found ${unescapedAmpMatch.length} unescaped "&" character(s)`);
  }

  const locs = [];
  const locRegex = /<loc>\s*([^<\s][^<]*?)\s*<\/loc>/g;
  let match;
  while ((match = locRegex.exec(xmlContent)) !== null) {
    locs.push(match[1].trim());
  }

  if (locs.length > MAX_URLS_PER_SITEMAP) {
    errors.push(`URL count ${locs.length} exceeds 50,000 limit`);
  }

  return {
    valid: errors.length === 0,
    type: isIndex ? 'sitemapindex' : 'urlset',
    urls: locs,
    byteLength,
    errors,
  };
}

export function validateAllSitemaps({ projectRoot = process.cwd(), baseUrl = 'https://www.magnevents.in' } = {}) {
  const publicDir = path.join(projectRoot, 'public');
  const sitemapsDir = path.join(publicDir, 'sitemaps');
  const normalizedBase = baseUrl.replace(/\/+$/, '');

  const indexPath = path.join(publicDir, 'sitemap.xml');
  const aliasIndexPath = path.join(publicDir, 'sitemap-index.xml');

  const filesChecked = [];
  const invalidUrls = [];
  const duplicateUrls = [];
  const errors = [];
  const seenAllShardUrls = new Set();

  // Check primary sitemap.xml index + alias
  for (const [label, filePath] of [
    ['sitemap.xml', indexPath],
    ['sitemap-index.xml', aliasIndexPath],
  ]) {
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing canonical sitemap index file: /${label}`);
      continue;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = parseXmlSitemapContent(raw);
    const hasGzip = fs.existsSync(`${filePath}.gz`);
    filesChecked.push({
      file: `/${label}`,
      type: parsed.type,
      urlCount: parsed.urls.length,
      byteLength: parsed.byteLength,
      gzipAvailable: hasGzip,
      valid: parsed.valid,
      errors: parsed.errors,
    });
    if (!parsed.valid) {
      errors.push(...parsed.errors.map((e) => `${label}: ${e}`));
    }
  }

  // Inspect all shard XML files under public/sitemaps
  let preservedCount = 0;
  let additiveCount = 0;
  const additiveUrls = [];

  if (!fs.existsSync(sitemapsDir)) {
    errors.push('Missing public/sitemaps directory');
  } else {
    const xmlFiles = fs
      .readdirSync(sitemapsDir)
      .filter((f) => f.endsWith('.xml'))
      .sort();

    // Ensure all 6 preserved shards are still present
    const preservedFileNames = PRESERVED_EXISTING_SHARDS.map((p) => p.replace(/^\/sitemaps\//, ''));
    for (const preservedFile of preservedFileNames) {
      if (!xmlFiles.includes(preservedFile)) {
        errors.push(`Preserved existing shard missing: /sitemaps/${preservedFile}`);
      }
    }

    for (const fileName of xmlFiles) {
      const fullPath = path.join(sitemapsDir, fileName);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const parsed = parseXmlSitemapContent(raw);
      const isPreserved = preservedFileNames.includes(fileName);
      const hasGzip = fs.existsSync(`${fullPath}.gz`);

      const shardDuplicates = [];
      const shardInvalid = [];

      for (const u of parsed.urls) {
        const unescaped = u
          .replace(/&amp;/g, '&')
          .replace(/&apos;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/&gt;/g, '>')
          .replace(/&lt;/g, '<');

        let pathname = '';
        try {
          const parsedUrl = new URL(unescaped);
          pathname = parsedUrl.pathname;
        } catch {
          shardInvalid.push({ shard: fileName, url: u, reason: 'Malformed URL' });
          continue;
        }

        // Check private/redirecting exclusions
        const isPrivate = PRIVATE_DISALLOW_PATHS.some((p) => pathname.startsWith(p.replace(/\/$/, '')));
        if (isPrivate) {
          shardInvalid.push({ shard: fileName, url: unescaped, reason: 'Private route exposed in sitemap' });
        }

        if (!isPreserved && REDIRECTING_PATHS_EXCLUDE.has(pathname)) {
          shardInvalid.push({ shard: fileName, url: unescaped, reason: 'Redirecting URL in additive sitemap' });
        }

        if (!isPreserved) {
          if (seenAllShardUrls.has(unescaped)) {
            shardDuplicates.push({ shard: fileName, url: unescaped });
          } else {
            seenAllShardUrls.add(unescaped);
          }
          additiveUrls.push({ shard: fileName, url: unescaped, pathname });
        }
      }

      if (isPreserved) preservedCount += parsed.urls.length;
      else additiveCount += parsed.urls.length;

      invalidUrls.push(...shardInvalid);
      duplicateUrls.push(...shardDuplicates);

      if (!parsed.valid) {
        errors.push(...parsed.errors.map((e) => `/sitemaps/${fileName}: ${e}`));
      }

      const stat = fs.statSync(fullPath);
      filesChecked.push({
        file: `/sitemaps/${fileName}`,
        category: isPreserved ? 'preserved' : 'additive',
        type: parsed.type,
        urlCount: parsed.urls.length,
        byteLength: parsed.byteLength,
        gzipAvailable: hasGzip,
        lastModified: stat.mtime.toISOString(),
        valid: parsed.valid && shardInvalid.length === 0,
        errors: parsed.errors,
      });
    }
  }

  return {
    valid: errors.length === 0 && invalidUrls.length === 0,
    baseUrl: normalizedBase,
    totalShardFiles: filesChecked.filter((f) => f.file.startsWith('/sitemaps/')).length,
    preservedShardCount: PRESERVED_EXISTING_SHARDS.length,
    preservedUrlCount: preservedCount,
    additiveUrlCount: additiveCount,
    totalUrlCount: preservedCount + additiveCount,
    filesChecked,
    duplicateUrls,
    invalidUrls,
    errors,
  };
}

export async function validateRobotsTxtConfig({ robotsConfigOverride = null } = {}) {
  const robotsConfig =
    robotsConfigOverride ||
    (typeof buildRobotsConfig === 'function' ? buildRobotsConfig() : buildRobotsConfig);

  const rules = Array.isArray(robotsConfig?.rules) ? robotsConfig.rules : [];
  const sitemaps = Array.isArray(robotsConfig?.sitemap)
    ? robotsConfig.sitemap
    : robotsConfig?.sitemap
      ? [robotsConfig.sitemap]
      : [];

  const ruleByUa = new Map();
  for (const r of rules) {
    const agents = Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent];
    for (const ua of agents) {
      ruleByUa.set(ua, r);
    }
  }

  const crawlerChecks = CRAWLER_CATALOG.map((crawler) => {
    const directRule = ruleByUa.get(crawler.userAgent) || ruleByUa.get('*');
    const allowList = directRule?.allow ? (Array.isArray(directRule.allow) ? directRule.allow : [directRule.allow]) : [];
    const disallowList = directRule?.disallow
      ? Array.isArray(directRule.disallow)
        ? directRule.disallow
        : [directRule.disallow]
      : [];

    const hasExplicitRule = ruleByUa.has(crawler.userAgent);
    const isBlockedSitewide = disallowList.includes('/');

    let policyAligned = false;
    if (crawler.policy === 'disallow_all' || !crawler.allowPublic) {
      policyAligned = isBlockedSitewide;
    } else {
      policyAligned =
        !isBlockedSitewide &&
        allowList.includes('/') &&
        PRIVATE_DISALLOW_PATHS.every((p) => disallowList.includes(p));
    }

    // Verify rendering assets (_next/static, etc.) are never accidentally disallowed for search engines
    const blocksCssOrJs =
      disallowList.includes('/_next/') ||
      disallowList.includes('/_next/static/') ||
      disallowList.includes('/*.js') ||
      disallowList.includes('/*.css');

    return {
      userAgent: crawler.userAgent,
      category: crawler.category,
      purpose: crawler.purpose,
      expectedPolicy: crawler.policy,
      hasExplicitRule,
      isBlockedSitewide,
      blocksCssOrJs,
      policyAligned: policyAligned && !blocksCssOrJs,
    };
  });

  const wildcardRule = ruleByUa.get('*') || {};
  const wildcardDisallows = Array.isArray(wildcardRule.disallow)
    ? wildcardRule.disallow
    : wildcardRule.disallow
      ? [wildcardRule.disallow]
      : [];

  const missingPrivateDisallows = PRIVATE_DISALLOW_PATHS.filter((p) => !wildcardDisallows.includes(p));
  const missingLegacyDisallows = LEGACY_EMPTY_SITEMAP_DISALLOWS.filter((p) => !wildcardDisallows.includes(p));
  const missingSitemaps = ALL_SITEMAP_RELATIVE_URLS.filter(
    (rel) => !sitemaps.some((s) => s.endsWith(rel))
  );

  const failingCrawlers = crawlerChecks.filter((c) => !c.policyAligned);
  const valid =
    failingCrawlers.length === 0 &&
    missingPrivateDisallows.length === 0 &&
    sitemaps.some((s) => s.endsWith('/sitemap.xml'));

  return {
    valid,
    ruleCount: rules.length,
    sitemapCount: sitemaps.length,
    sitemaps,
    crawlerChecks,
    failingCrawlers,
    missingPrivateDisallows,
    missingLegacyDisallows,
    missingSitemaps,
  };
}

export async function runFullSeoAudit({
  projectRoot = process.cwd(),
  baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in',
} = {}) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const citySummary = getCityAuditSummary();
  const artistsPool = await getLiveArtistsPool();
  const sitemapReport = validateAllSitemaps({ projectRoot, baseUrl: normalizedBase });
  const robotsReport = await validateRobotsTxtConfig();

  // Compute canonical & metadata health across programmatic routes without faking data
  const seenCanonicals = new Map();
  const seenTitles = new Map();
  const missingMetadata = [];
  const duplicateCanonicals = [];
  const duplicateMetadataTitles = [];
  const noindexPages = [];
  const brokenInternalLinks = [];

  const checkPageEntry = (urlPath, title, description, indexable) => {
    const canonical = `${normalizedBase}${urlPath}`;
    if (!title || title.length < 10 || !description || description.length < 40) {
      missingMetadata.push({ url: canonical, titleLen: title?.length || 0, descLen: description?.length || 0 });
    }
    if (seenCanonicals.has(canonical)) {
      duplicateCanonicals.push({ canonical, firstSeen: seenCanonicals.get(canonical), duplicate: urlPath });
    } else {
      seenCanonicals.set(canonical, urlPath);
    }
    if (title) {
      if (seenTitles.has(title)) {
        duplicateMetadataTitles.push({ title, urls: [seenTitles.get(title), urlPath] });
      } else {
        seenTitles.set(title, urlPath);
      }
    }
    if (!indexable) {
      noindexPages.push({ url: canonical, reason: 'insufficient_unique_inventory' });
    }
  };

  let eligibleCityPages = 0;
  for (const city of ENRICHED_CITIES_1063) {
    const inv = filterVerifiedArtistsForCity(city, artistsPool);
    if (inv.indexingEligible) eligibleCityPages += 1;

    const cityPath = `/artists/${city.slug}`;
    checkPageEntry(
      cityPath,
      city.seoTitle,
      city.seoDescription,
      inv.indexingEligible
    );

    // Check city -> state link integrity
    if (!getStateBySlug(city.stateSlug)) {
      brokenInternalLinks.push({
        source: cityPath,
        target: `/states/${city.stateSlug}`,
        reason: 'Missing state registry entry',
      });
    }
  }

  for (const state of ALL_STATES_LIST) {
    const cityCount = state.cities.length;
    checkPageEntry(
      `/states/${state.slug}`,
      `Book Live Singers, Bands & DJs in ${state.name} | Magnevents`,
      `Discover verified live singers, acoustic bands, DJs, and performers across ${cityCount} cities in ${state.name}, India on Magnevents.`,
      cityCount > 0
    );
  }

  for (const cat of SEO_CATEGORIES) {
    checkPageEntry(
      `/artists/${cat.slug}`,
      cat.seoTitle,
      cat.seoDescription,
      true
    );
  }

  let eligibleComboCount = 0;
  for (const city of ENRICHED_CITIES_1063) {
    const inv = filterVerifiedArtistsForCity(city, artistsPool);
    if (!city.isTier1Hub || !inv.localInventoryEligible) continue;
    const cityPath = `/artists/${city.slug}`;
    for (const cat of SEO_CATEGORIES) {
      const catEntry = (inv.availableCategories || []).find((c) => c.slug === cat.slug);
      if (catEntry && catEntry.count > 0) {
        eligibleComboCount += 1;
        if (!getSeoCategoryBySlug(cat.slug)) {
          brokenInternalLinks.push({
            source: cityPath,
            target: `/artists/${city.slug}/${cat.slug}`,
            reason: 'Invalid category slug in internal link',
          });
        }
        checkPageEntry(
          `/artists/${city.slug}/${cat.slug}`,
          `Book ${cat.name} in ${city.name}, ${city.state} | Magnevents`,
          `Hire verified ${cat.name.toLowerCase()} in ${city.name} (${city.state}) for weddings, corporate events, and private parties with direct pricing on Magnevents.`,
          true
        );
      }
    }
  }

  const artistSlugs = new Set();
  for (const artist of artistsPool) {
    const aSlug = getCanonicalArtistSlug(artist);
    if (!aSlug || artistSlugs.has(aSlug)) continue;
    artistSlugs.add(aSlug);
    checkPageEntry(
      `/artist/${aSlug}`,
      `${artist.public_alias || artist.name} — Live ${artist.category || 'Artist'} Booking | Magnevents`,
      artist.bio || `Book verified performer ${artist.public_alias || artist.name} from ${artist.city || 'India'} on Magnevents.`,
      true
    );
  }

  const lastGeneration = readJsonSafe(path.join(getDataSeoDir(projectRoot), 'last-generation.json'));
  const totalIndexedEligibleUrls =
    eligibleCityPages +
    ALL_STATES_LIST.length +
    SEO_CATEGORIES.length +
    eligibleComboCount +
    artistSlugs.size +
    8; // verified static core hubs

  const auditReport = {
    generatedAt: new Date().toISOString(),
    overview: {
      totalRegisteredCities: citySummary.totalSourceCities,
      totalUniqueCitySlugs: citySummary.uniqueVerifiedCities,
      duplicateCitySlugsFound: citySummary.duplicateCount,
      totalStates: citySummary.statesAndUTsCount,
      totalEligibleCityPages: eligibleCityPages,
      thinContentCitiesExcludedFromSitemap: ENRICHED_CITIES_1063.length - eligibleCityPages,
      totalIndexedEligibleUrls,
      totalGeneratedSitemapUrls: sitemapReport.totalUrlCount,
      preservedSitemapUrls: sitemapReport.preservedUrlCount,
      additiveSitemapUrls: sitemapReport.additiveUrlCount,
      totalArtistPages: artistSlugs.size,
      totalCategoryPages: SEO_CATEGORIES.length,
      totalLocationCategoryPages: eligibleComboCount,
      totalServicePages: SEO_CATEGORIES.length + 3,
      lastSitemapGeneration: lastGeneration?.generatedAt || sitemapReport.filesChecked[0]?.lastModified || null,
      lastCrawlerAudit: new Date().toISOString(),
      robotsValidationStatus: robotsReport.valid ? 'VALID' : 'ATTENTION_REQUIRED',
      sitemapValidationStatus: sitemapReport.valid ? 'VALID' : 'ATTENTION_REQUIRED',
      missingMetadataCount: missingMetadata.length,
      duplicateCanonicalCount: duplicateCanonicals.length,
      duplicateTitleCount: duplicateMetadataTitles.length,
      noindexPageCount: noindexPages.length,
      brokenInternalLinkCount: brokenInternalLinks.length,
      invalidSitemapUrlCount: sitemapReport.invalidUrls.length,
    },
    robots: robotsReport,
    sitemap: sitemapReport,
    diagnostics: {
      missingMetadata: missingMetadata.slice(0, 50),
      duplicateCanonicals: duplicateCanonicals.slice(0, 50),
      duplicateMetadataTitles: duplicateMetadataTitles.slice(0, 50),
      thinContentSample: noindexPages.slice(0, 50),
      brokenInternalLinks: brokenInternalLinks.slice(0, 50),
    },
  };

  try {
    writeJsonAtomic(path.join(getDataSeoDir(projectRoot), 'last-audit.json'), auditReport);
  } catch {
    // Non-fatal in read-only test environments
  }

  return auditReport;
}

export async function runSitemapGenerationAction({
  projectRoot = process.cwd(),
  baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in',
} = {}) {
  const result = await generateAllSitemaps({ projectRoot, baseUrl });
  try {
    writeJsonAtomic(path.join(getDataSeoDir(projectRoot), 'last-generation.json'), result);
  } catch {
    // Non-fatal in read-only environments
  }
  return result;
}

export async function reviewCityEligibility({
  search = '',
  stateSlug = '',
  eligibility = 'all', // 'all' | 'indexable' | 'noindex'
  page = 1,
  pageSize = 25,
  baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in',
} = {}) {
  const artistsPool = await getLiveArtistsPool();
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const query = String(search || '').trim().toLowerCase();
  const cleanStateSlug = String(stateSlug || '').trim().toLowerCase();

  const rows = [];
  for (const city of ENRICHED_CITIES_1063) {
    if (cleanStateSlug && city.stateSlug !== cleanStateSlug) continue;
    if (
      query &&
      !city.name.toLowerCase().includes(query) &&
      !city.slug.includes(query) &&
      !city.state.toLowerCase().includes(query)
    ) {
      continue;
    }

    const inv = filterVerifiedArtistsForCity(city, artistsPool);
    if (eligibility === 'indexable' && !inv.indexingEligible) continue;
    if (eligibility === 'noindex' && inv.indexingEligible) continue;

    rows.push({
      name: city.name,
      slug: city.slug,
      state: city.state,
      stateSlug: city.stateSlug,
      region: city.region,
      tier: city.isTier1Hub ? 'tier1' : 'regional',
      servingArtistCount: inv.servingCount,
      indexingEligible: inv.indexingEligible,
      eligibleCategoriesCount: (inv.availableCategories || []).length,
      canonicalUrl: city.canonicalUrl || `${normalizedBase}/artists/${city.slug}`,
    });
  }

  const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 25));
  const safePage = Math.max(1, Number(page) || 1);
  const start = (safePage - 1) * safePageSize;
  const paginated = rows.slice(start, start + safePageSize);

  return {
    totalMatching: rows.length,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(rows.length / safePageSize)),
    items: paginated,
  };
}

export function getCachedAuditSummary(projectRoot = process.cwd()) {
  const lastAudit = readJsonSafe(path.join(getDataSeoDir(projectRoot), 'last-audit.json'));
  const lastGeneration = readJsonSafe(path.join(getDataSeoDir(projectRoot), 'last-generation.json'));
  return { lastAudit, lastGeneration };
}
