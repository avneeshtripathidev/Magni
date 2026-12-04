/**
 * Additive XML Sitemap Builder & Audit Engine for Magnevents AWS Booking Platform.
 * - Preserves ALL existing 6 sitemap shards intact (`sitemap-core.xml`, `sitemap-artists.xml`, etc.)
 * - Adds granular shards: static.xml, cities.xml, states.xml, categories.xml,
 *   artists.xml, services.xml, blog.xml, and location-categories.xml.
 * - Enforces XML escaping, canonical deduplication, noindex/redirect/private exclusion,
 *   50,000 URL / <50MB shard splitting, gzip companions, and persistent backup dir syncing.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { INDIAN_CITIES_1063 } from '../../app/constants/indianCities1063.js';
import { MASTER_OCCASIONS } from '../../app/constants/masterOccasionTaxonomy.js';
import { defaultBlogs } from '../../app/blog-post/data.js';
import { getCanonicalArtistSlug } from '../../app/utils/nameFormatter.js';
import { sanitizePublicArtistRow } from '../../app/utils/publicArtistQuery.js';
import {
  ALL_STATES_LIST,
  ENRICHED_CITIES_1063,
  TIER_1_INDEXABLE_CITY_SLUGS,
  filterVerifiedArtistsForCity,
} from './indianCitiesRegistry.js';
import { SEO_CATEGORIES, matchesArtistCategory } from './seoCategoriesRegistry.js';

export const MAX_URLS_PER_SITEMAP = 50000;
export const MAX_BYTES_PER_SITEMAP = 45 * 1024 * 1024; // Safety margin below 50 MB uncompressed limit

export const PRESERVED_EXISTING_SHARDS = [
  '/sitemaps/sitemap-core.xml',
  '/sitemaps/sitemap-artists.xml',
  '/sitemaps/sitemap-seasonal-festivals.xml',
  '/sitemaps/sitemap-weddings-tier1.xml',
  '/sitemaps/sitemap-private-parties-tier1.xml',
  '/sitemaps/sitemap-cities-general.xml',
];

export const REDIRECTING_PATHS_EXCLUDE = new Set([
  '/book',
  '/contact',
  '/search',
  '/register',
  '/register/artist',
  '/about',
  '/dashboard',
  '/city',
  '/mobile-home',
  '/null',
]);

export function slugifySegment(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/&+/g, '-and-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(entries = [], defaultLastMod) {
  const fallbackDate = defaultLastMod || new Date().toISOString().split('T')[0];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const entry of entries) {
    const loc = escapeXml(entry.url);
    const lastmod = escapeXml(entry.lastModified || fallbackDate);
    const changefreq = escapeXml(entry.changeFrequency || 'weekly');
    const priority = (entry.priority !== undefined ? Number(entry.priority) : 0.8).toFixed(2);
    xml += '  <url>\n';
    xml += `    <loc>${loc}</loc>\n`;
    xml += `    <lastmod>${lastmod}</lastmod>\n`;
    xml += `    <changefreq>${changefreq}</changefreq>\n`;
    xml += `    <priority>${priority}</priority>\n`;
    xml += '  </url>\n';
  }
  xml += '</urlset>\n';
  return xml;
}

export function buildSitemapIndexXml(shardEntries = [], defaultLastMod) {
  const fallbackDate = defaultLastMod || new Date().toISOString().split('T')[0];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const shard of shardEntries) {
    xml += '  <sitemap>\n';
    xml += `    <loc>${escapeXml(shard.loc)}</loc>\n`;
    xml += `    <lastmod>${escapeXml(shard.lastmod || fallbackDate)}</lastmod>\n`;
    xml += '  </sitemap>\n';
  }
  xml += '</sitemapindex>\n';
  return xml;
}

/**
 * Splits a shard automatically if URLs exceed 50,000 or 45MB uncompressed,
 * and writes both .xml and .xml.gz into outDir (and optional persistentDir).
 */
export function writeShardWithSplitAndGzip({
  baseFileName, // e.g. 'cities.xml'
  entries,
  outDir,
  persistentDir = null,
  baseUrl,
  defaultLastMod,
}) {
  const chunks = [];
  let currentChunk = [];
  let currentBytes = 128;

  for (const item of entries) {
    const estBytes = Buffer.byteLength(item.url || '', 'utf8') + 140;
    if (
      currentChunk.length >= MAX_URLS_PER_SITEMAP ||
      (currentChunk.length > 0 && currentBytes + estBytes > MAX_BYTES_PER_SITEMAP)
    ) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentBytes = 128;
    }
    currentChunk.push(item);
    currentBytes += estBytes;
  }
  chunks.push(currentChunk);

  const generatedFiles = [];
  const ext = '.xml';
  const stem = baseFileName.endsWith(ext) ? baseFileName.slice(0, -ext.length) : baseFileName;

  for (let idx = 0; idx < chunks.length; idx++) {
    const fileName = idx === 0 ? `${stem}.xml` : `${stem}-${idx + 1}.xml`;
    const xml = buildSitemapXml(chunks[idx], defaultLastMod);
    const gz = zlib.gzipSync(Buffer.from(xml, 'utf8'));

    fs.writeFileSync(path.join(outDir, fileName), xml, 'utf8');
    fs.writeFileSync(path.join(outDir, `${fileName}.gz`), gz);

    if (persistentDir) {
      fs.mkdirSync(persistentDir, { recursive: true });
      fs.writeFileSync(path.join(persistentDir, fileName), xml, 'utf8');
      fs.writeFileSync(path.join(persistentDir, `${fileName}.gz`), gz);
    }

    generatedFiles.push({
      fileName,
      urlCount: chunks[idx].length,
      byteSize: Buffer.byteLength(xml, 'utf8'),
      loc: `${baseUrl}/sitemaps/${fileName}`,
      lastmod: defaultLastMod,
    });
  }

  return generatedFiles;
}

export async function fetchActiveArtistsForSitemap() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !anonKey) return [];

  try {
    let res = await fetch(
      `${supabaseUrl}/rest/v1/artists?select=id,public_slug,public_code,slug,public_alias,alias,artist_no,category,sub_category,city,state,is_live,updated_at&is_live=eq.true`,
      {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) {
      res = await fetch(
        `${supabaseUrl}/rest/v1/artists?select=id,alias,artist_no,category,sub_category,city,state,is_live,updated_at&is_live=eq.true`,
        {
          headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
          signal: AbortSignal.timeout(10000),
        }
      );
    }
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r) => ({ ...sanitizePublicArtistRow(r), updated_at: r.updated_at }));
      }
    }
  } catch {
    // Graceful empty fallback if Supabase is unreachable during offline test/build
  }
  return [];
}

export async function fetchPublishedBlogsForSitemap() {
  const urls = [];
  const seen = new Set();
  const pushBlogPath = (blogPath, lastmod = null) => {
    if (!blogPath || seen.has(blogPath)) return;
    seen.add(blogPath);
    urls.push({ path: blogPath, lastmod });
  };

  for (const b of defaultBlogs || []) {
    if (b?.slug) pushBlogPath(`/blog-post/${b.slug}`, null);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (supabaseUrl && anonKey) {
    try {
      const [blogsRes, seoBlogsRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/blogs?select=slug,created_at`, {
          headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
          signal: AbortSignal.timeout(8000),
        }).catch(() => null),
        fetch(
          `${supabaseUrl}/rest/v1/seo_blogs?select=slug,created_at,status,seo_cities(slug)&status=eq.published`,
          {
            headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
            signal: AbortSignal.timeout(8000),
          }
        ).catch(() => null),
      ]);

      if (blogsRes?.ok) {
        const rows = await blogsRes.json();
        for (const row of rows || []) {
          if (row?.slug) {
            pushBlogPath(
              `/blog-post/${row.slug}`,
              row.created_at ? String(row.created_at).split('T')[0] : null
            );
          }
        }
      }

      if (seoBlogsRes?.ok) {
        const rows = await seoBlogsRes.json();
        for (const row of rows || []) {
          const citySlug = row?.seo_cities?.slug;
          if (row?.slug && citySlug && citySlug !== 'null') {
            pushBlogPath(
              `/city/${citySlug}/blog/${row.slug}`,
              row.created_at ? String(row.created_at).split('T')[0] : null
            );
          }
        }
      }
    } catch {
      // ignore optional blog fetch failure
    }
  }

  return urls;
}

function dedupeEntries(list) {
  const seen = new Set();
  const clean = [];
  for (const item of list) {
    if (!item?.url) continue;
    const u = item.url.replace(/\/+$/, '') || item.url;
    if (seen.has(u)) continue;
    seen.add(u);
    clean.push({ ...item, url: u });
  }
  return clean;
}

function calculateSeasonalBoost(occasion, targetDate = new Date()) {
  if (!occasion || (occasion.cluster !== 'festival' && occasion.cluster !== 'year-end')) {
    return { priority: 0.88, changefreq: 'weekly' };
  }
  const currentMonth = targetDate.getMonth() + 1;
  if (occasion.peakWindow) {
    const { startMonth, startDay, endMonth, endDay } = occasion.peakWindow;
    const currentYear = targetDate.getFullYear();
    let eventStartDate = new Date(currentYear, startMonth - 1, startDay);
    let eventEndDate = new Date(currentYear, endMonth - 1, endDay);
    if (endMonth < startMonth) {
      if (currentMonth <= endMonth) eventStartDate = new Date(currentYear - 1, startMonth - 1, startDay);
      else eventEndDate = new Date(currentYear + 1, endMonth - 1, endDay);
    }
    if (targetDate >= eventStartDate && targetDate <= eventEndDate) return { priority: 1.0, changefreq: 'daily' };
    let diffDays = Math.ceil((eventStartDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) diffDays = Math.ceil((new Date(currentYear + 1, startMonth - 1, startDay).getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 60 && diffDays > 0) {
      return { priority: parseFloat((0.88 + ((60 - diffDays) / 60) * 0.1).toFixed(2)), changefreq: diffDays <= 14 ? 'daily' : 'weekly' };
    }
  }
  if (occasion.activeMonths?.includes(currentMonth)) return { priority: 0.9, changefreq: 'daily' };
  return { priority: 0.75, changefreq: 'monthly' };
}

/**
 * Generates BOTH all preserved legacy sitemap shards AND all new additive shards,
 * writing the combined master index to /sitemap.xml and /sitemaps/sitemap-index.xml.
 */
export async function generateAllSitemaps({
  projectRoot = process.cwd(),
  baseUrl = 'https://www.magnevents.in',
} = {}) {
  const cleanBase = String(baseUrl).replace(/\/+$/, '');
  const now = new Date().toISOString().split('T')[0];
  const rootPublicDir = path.join(projectRoot, 'public');
  const outDir = path.join(rootPublicDir, 'sitemaps');
  const persistentRoot = path.join(projectRoot, 'data', 'seo');
  const persistentSitemapsDir = path.join(persistentRoot, 'sitemaps');

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(persistentSitemapsDir, { recursive: true });

  const [artistsPool, blogEntries] = await Promise.all([
    fetchActiveArtistsForSitemap(),
    fetchPublishedBlogsForSitemap(),
  ]);

  // =========================================================================
  // PART A: PRESERVE ALL 6 EXISTING SHARDS INTACT (Zero deletion guarantee!)
  // =========================================================================
  const legacyCoreRoutes = [
    { route: '', priority: 1.0, changeFrequency: 'daily' },
    { route: '/artists', priority: 0.98, changeFrequency: 'daily' },
    { route: '/weddings', priority: 0.96, changeFrequency: 'weekly' },
    { route: '/ai-search', priority: 0.9, changeFrequency: 'weekly' },
    { route: '/search', priority: 0.9, changeFrequency: 'weekly' },
    { route: '/book', priority: 0.9, changeFrequency: 'weekly' },
    { route: '/services', priority: 0.88, changeFrequency: 'weekly' },
    { route: '/pricing', priority: 0.88, changeFrequency: 'weekly' },
    { route: '/how-to-book', priority: 0.85, changeFrequency: 'weekly' },
    { route: '/why-choose', priority: 0.85, changeFrequency: 'weekly' },
    { route: '/gallery', priority: 0.8, changeFrequency: 'weekly' },
    { route: '/testimonials', priority: 0.8, changeFrequency: 'weekly' },
    { route: '/blog-post', priority: 0.85, changeFrequency: 'weekly' },
  ].filter((item) => !REDIRECTING_PATHS_EXCLUDE.has(item.route)).map((item) => ({ url: `${cleanBase}${item.route}`, lastModified: now, changeFrequency: item.changeFrequency, priority: item.priority }));

  const nationalServicePaths = [
    '/singers-near-me', '/live-singers-near-me', '/singer-booking-near-me',
    '/live-singer-for-party', '/professional-singer-booking', '/affordable-singer-for-wedding',
    '/female-singer-booking', '/male-singer-booking', '/bollywood-singer-for-event',
    '/sufi-singer-booking', '/acoustic-singer-booking', '/live-band-booking',
    '/guitarist-for-private-party', '/celebrity-singer-booking', '/wedding-singer-booking',
    '/live-band-for-wedding', '/sufi-night-for-wedding', '/mehndi-singer-booking',
    '/sangeet-singer-booking', '/haldi-ceremony-singer-booking', '/reception-live-music',
    '/engagement-party-singer', '/wedding-entertainment-packages', '/corporate-event-singer',
    '/live-band-for-corporate-event', '/office-party-entertainment', '/corporate-gala-live-music',
    '/annual-function-singer', '/product-launch-entertainment', '/singer-booking-price',
    '/wedding-singer-cost', '/live-band-booking-price', '/sufi-singer-booking-price',
    '/affordable-live-music-packages', '/singer-for-party-under-10000', '/singer-for-house-party',
    '/dj-booking-near-me', '/wedding-dj-booking', '/house-party-dj-booking',
    '/wedding-anchor-booking', '/corporate-event-anchor', '/standup-comedian-booking',
    '/magician-booking-near-me', '/qawwali-group-booking', '/ghazal-singer-booking',
    '/punjabi-singer-booking', '/bhajan-singer-booking', '/mata-ki-chowki-singer-booking',
  ];

  const legacyBlogUrls = (defaultBlogs || [])
    .slice(0, 5)
    .filter((b) => b?.slug)
    .map((b) => ({ url: `${cleanBase}/blog-post/${b.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.82 }));

  const shard1CoreUrls = dedupeEntries([
    ...legacyCoreRoutes,
    ...nationalServicePaths.map((r) => ({ url: `${cleanBase}${r}`, lastModified: now, changeFrequency: 'weekly', priority: 0.88 })),
    ...legacyBlogUrls,
  ]);

  const canonicalArtistUrls = dedupeEntries(
    artistsPool
      .map((artist) => {
        const slug = getCanonicalArtistSlug(artist);
        if (!slug || slug.includes('%20') || slug.includes(' ') || /^[0-9a-f]{8}-[0-9a-f]{4}/.test(slug)) return null;
        return {
          url: `${cleanBase}/artist/${slug}`,
          lastModified: artist.updated_at ? String(artist.updated_at).split('T')[0] : now,
          changeFrequency: 'weekly',
          priority: 0.95,
        };
      })
      .filter(Boolean)
  );

  const tier1CitiesList = INDIAN_CITIES_1063.filter((c) => TIER_1_INDEXABLE_CITY_SLUGS.has(c.slug));

  const festivalOccasions = MASTER_OCCASIONS.filter((o) => o.cluster === 'festival' || o.cluster === 'year-end');
  const shard3SeasonalUrls = [];
  for (const occ of festivalOccasions) {
    const boost = calculateSeasonalBoost(occ);
    for (const city of tier1CitiesList) {
      shard3SeasonalUrls.push({ url: `${cleanBase}/${occ.slug}-entertainment-in-${city.slug}`, lastModified: now, changeFrequency: boost.changefreq, priority: boost.priority });
      const perf = slugifySegment(occ.idealPerformers[0] || 'Singer') || 'singer';
      shard3SeasonalUrls.push({ url: `${cleanBase}/${perf}-for-${occ.slug}-in-${city.slug}`, lastModified: now, changeFrequency: boost.changefreq, priority: boost.priority });
    }
  }

  const weddingOccasions = MASTER_OCCASIONS.filter((o) => o.cluster === 'wedding');
  const shard4WeddingTier1 = [];
  for (const occ of weddingOccasions) {
    const hasDJ = occ.idealPerformers.some((p) => p.toLowerCase().includes('dj'));
    const hasDhol = occ.idealPerformers.some((p) => p.toLowerCase().includes('dhol'));
    const hasMusician = occ.idealPerformers.some((p) => /violinist|flutist|sitar|nadaswaram|santoor|veena/i.test(p));
    for (const city of tier1CitiesList) {
      shard4WeddingTier1.push({ url: `${cleanBase}/${occ.slug}-singer-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 });
      shard4WeddingTier1.push({ url: `${cleanBase}/${occ.slug}-live-band-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.89 });
      if (hasDJ) shard4WeddingTier1.push({ url: `${cleanBase}/${occ.slug}-dj-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.89 });
      if (hasDhol) shard4WeddingTier1.push({ url: `${cleanBase}/${occ.slug}-dhol-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.88 });
      if (hasMusician) shard4WeddingTier1.push({ url: `${cleanBase}/${occ.slug}-musician-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.88 });
    }
  }

  const partyOccasions = MASTER_OCCASIONS.filter((o) => o.cluster === 'private-party');
  const shard6PartyTier1 = [];
  for (const occ of partyOccasions) {
    for (const city of tier1CitiesList) {
      shard6PartyTier1.push({ url: `${cleanBase}/${occ.slug}-singer-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.88 });
      shard6PartyTier1.push({ url: `${cleanBase}/${occ.slug}-dj-in-${city.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.87 });
    }
  }

  const PAN_PATTERNS = [
    { pattern: (c) => `/city/${c}`, priority: 0.92 },
    { pattern: (c) => `/singer-in-${c}`, priority: 0.9 },
    { pattern: (c) => `/wedding-singer-in-${c}`, priority: 0.9 },
    { pattern: (c) => `/dj-in-${c}`, priority: 0.89 },
    { pattern: (c) => `/wedding-dj-in-${c}`, priority: 0.89 },
    { pattern: (c) => `/live-band-in-${c}`, priority: 0.89 },
    { pattern: (c) => `/wedding-band-in-${c}`, priority: 0.88 },
    { pattern: (c) => `/bollywood-singer-in-${c}`, priority: 0.87 },
    { pattern: (c) => `/sufi-singer-in-${c}`, priority: 0.86 },
    { pattern: (c) => `/punjabi-singer-in-${c}`, priority: 0.86 },
    { pattern: (c) => `/corporate-event-singer-in-${c}`, priority: 0.86 },
    { pattern: (c) => `/birthday-singer-in-${c}`, priority: 0.85 },
    { pattern: (c) => `/house-party-singer-in-${c}`, priority: 0.85 },
    { pattern: (c) => `/sangeet-singer-in-${c}`, priority: 0.87 },
  ];
  const shard8GeneralCityUrls = [];
  for (const c of tier1CitiesList) {
    for (const item of PAN_PATTERNS) {
      shard8GeneralCityUrls.push({ url: `${cleanBase}${item.pattern(c.slug)}`, lastModified: now, changeFrequency: 'weekly', priority: item.priority });
    }
  }

  // Write preserved shards cleanly
  const preservedIndexEntries = [
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-core.xml', entries: shard1CoreUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-artists.xml', entries: canonicalArtistUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-seasonal-festivals.xml', entries: dedupeEntries(shard3SeasonalUrls), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-weddings-tier1.xml', entries: dedupeEntries(shard4WeddingTier1), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-private-parties-tier1.xml', entries: dedupeEntries(shard6PartyTier1), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'sitemap-cities-general.xml', entries: dedupeEntries(shard8GeneralCityUrls), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
  ];

  // =========================================================================
  // PART B: NEW ADDITIVE SHARDS (No duplicate/redirecting/thin/empty URLs!)
  // =========================================================================
  const staticUrls = dedupeEntries(
    [
      { route: '', priority: 1.0, changeFrequency: 'daily' },
      { route: '/artists', priority: 0.98, changeFrequency: 'daily' },
      { route: '/weddings', priority: 0.96, changeFrequency: 'weekly' },
      { route: '/ai-search', priority: 0.9, changeFrequency: 'weekly' },
      { route: '/services', priority: 0.88, changeFrequency: 'weekly' },
      { route: '/pricing', priority: 0.88, changeFrequency: 'weekly' },
      { route: '/how-to-book', priority: 0.85, changeFrequency: 'weekly' },
      { route: '/why-choose', priority: 0.85, changeFrequency: 'weekly' },
      { route: '/gallery', priority: 0.8, changeFrequency: 'weekly' },
      { route: '/testimonials', priority: 0.8, changeFrequency: 'weekly' },
      { route: '/blog-post', priority: 0.85, changeFrequency: 'weekly' },
      { route: '/privacy', priority: 0.5, changeFrequency: 'yearly' },
      { route: '/terms', priority: 0.5, changeFrequency: 'yearly' },
    ]
      .filter((i) => !REDIRECTING_PATHS_EXCLUDE.has(i.route))
      .map((i) => ({ url: `${cleanBase}${i.route}`, lastModified: now, changeFrequency: i.changeFrequency, priority: i.priority }))
  );

  // All 1,063 verified Indian city landing pages (/artists/<city>)
  const eligibleCityEntries = [];
  const locationCategoryEntries = [];

  for (const city of ENRICHED_CITIES_1063) {
    const inv = filterVerifiedArtistsForCity(city, artistsPool);

    eligibleCityEntries.push({
      url: `${cleanBase}/artists/${city.slug}`,
      lastModified: city.lastUpdated || now,
      changeFrequency: 'weekly',
      priority: city.isTier1Hub ? 0.9 : 0.8,
    });

    // Combined location x category ONLY where city is Tier-1 AND category has genuine verified inventory
    if (city.isTier1Hub && inv.localInventoryEligible) {
      for (const cat of SEO_CATEGORIES) {
        const matched = inv.allServingArtists.filter((a) => matchesArtistCategory(a, cat));
        if (matched.length > 0) {
          locationCategoryEntries.push({
            url: `${cleanBase}/artists/${city.slug}/${cat.shortSlug}`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.88,
          });
        }
      }
    }
  }

  const stateUrls = dedupeEntries(
    ALL_STATES_LIST.map((st) => ({
      url: `${cleanBase}/states/${st.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.86,
    }))
  );

  const categoryUrls = dedupeEntries(
    SEO_CATEGORIES.map((cat) => ({
      url: `${cleanBase}/artists/${cat.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    }))
  );

  const serviceUrls = dedupeEntries(
    nationalServicePaths
      .filter((p) => !REDIRECTING_PATHS_EXCLUDE.has(p))
      .map((p) => ({
        url: `${cleanBase}${p}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.87,
      }))
  );

  const blogXmlUrls = dedupeEntries(
    blogEntries.map((b) => ({
      url: `${cleanBase}${b.path || `/blog-post/${b.slug}`}`,
      lastModified: b.lastmod || now,
      changeFrequency: 'weekly',
      priority: 0.83,
    }))
  );

  const additiveIndexEntries = [
    ...writeShardWithSplitAndGzip({ baseFileName: 'static.xml', entries: staticUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'cities.xml', entries: dedupeEntries(eligibleCityEntries), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'states.xml', entries: stateUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'categories.xml', entries: categoryUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'artists.xml', entries: canonicalArtistUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'services.xml', entries: serviceUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'blog.xml', entries: blogXmlUrls, outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
    ...writeShardWithSplitAndGzip({ baseFileName: 'location-categories.xml', entries: dedupeEntries(locationCategoryEntries), outDir, persistentDir: persistentSitemapsDir, baseUrl: cleanBase, defaultLastMod: now }),
  ];

  // Combine ALL preserved shards + ALL new additive shards in the single canonical /sitemap.xml
  const allShards = [...preservedIndexEntries, ...additiveIndexEntries];
  const masterIndexXml = buildSitemapIndexXml(allShards, now);
  const masterIndexGz = zlib.gzipSync(Buffer.from(masterIndexXml, 'utf8'));

  fs.writeFileSync(path.join(outDir, 'sitemap-index.xml'), masterIndexXml, 'utf8');
  fs.writeFileSync(path.join(rootPublicDir, 'sitemap-index.xml'), masterIndexXml, 'utf8');
  fs.writeFileSync(path.join(rootPublicDir, 'sitemap.xml'), masterIndexXml, 'utf8');
  fs.writeFileSync(path.join(rootPublicDir, 'sitemap.xml.gz'), masterIndexGz);

  fs.writeFileSync(path.join(persistentRoot, 'sitemap.xml'), masterIndexXml, 'utf8');
  fs.writeFileSync(path.join(persistentSitemapsDir, 'sitemap-index.xml'), masterIndexXml, 'utf8');

  // Keep disabled legacy placeholder files empty as before
  for (const legacyEmpty of ['sitemap-weddings-tier2.xml', 'sitemap-private-parties-tier2.xml', 'all-1063-cities-sitemap.xml', 'artists-categories-sitemap.xml', 'events-sitemap.xml']) {
    fs.writeFileSync(path.join(outDir, legacyEmpty), buildSitemapXml([], now), 'utf8');
  }

  const metadataSummary = {
    generatedAt: new Date().toISOString(),
    baseUrl: cleanBase,
    preservedShardCount: preservedIndexEntries.length,
    additiveShardCount: additiveIndexEntries.length,
    totalShards: allShards.length,
    totalPreservedUrls: preservedIndexEntries.reduce((s, f) => s + f.urlCount, 0),
    totalAdditiveUrls: additiveIndexEntries.reduce((s, f) => s + f.urlCount, 0),
    eligibleCitiesCount: eligibleCityEntries.length,
    totalCitiesInRegistry: ENRICHED_CITIES_1063.length,
    statesCount: stateUrls.length,
    categoriesCount: categoryUrls.length,
    artistsCount: canonicalArtistUrls.length,
    locationCategoriesCount: locationCategoryEntries.length,
    shards: allShards,
  };

  fs.writeFileSync(path.join(persistentRoot, 'last-generation.json'), JSON.stringify(metadataSummary, null, 2), 'utf8');
  return metadataSummary;
}
