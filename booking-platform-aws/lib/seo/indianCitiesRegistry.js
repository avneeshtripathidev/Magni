/**
 * Centralized Verified Indian Cities & 36 States/UTs Registry (1,063 Cities).
 * Reuses `indianCities1063.js` & `cityProximity.js` without inventing fake stats or counts.
 */

import { INDIAN_CITIES_1063, getCityBySlug as getBaseCityBySlug } from '../../app/constants/indianCities1063.js';
import { STATE_REGIONAL_CONTEXT } from '../../app/utils/seoTemplates.js';
import { NEARBY_CITY_CLUSTERS, isNearbyLocation } from '../../app/utils/cityProximity.js';
import { SEO_CATEGORIES, matchesArtistCategory } from './seoCategoriesRegistry.js';

export const TIER_1_INDEXABLE_CITY_SLUGS = new Set([
  'delhi', 'new-delhi', 'delhi-ncr', 'noida', 'greater-noida', 'gurgaon', 'gurugram', 'faridabad', 'ghaziabad',
  'mumbai', 'navi-mumbai', 'thane', 'pune', 'pimpri-chinchwad', 'kalyan-dombivli',
  'bangalore', 'bengaluru', 'hyderabad', 'secunderabad', 'chennai', 'kolkata',
  'ahmedabad', 'chandigarh', 'mohali', 'panchkula', 'zirakpur', 'jaipur', 'lucknow',
  'goa', 'north-goa', 'south-goa', 'panaji', 'indore', 'bhopal', 'surat',
  'patna', 'varanasi', 'agra', 'kanpur', 'vadodara', 'rajkot', 'ludhiana', 'amritsar',
  'jalandhar', 'dehradun', 'ranchi', 'bhubaneswar', 'raipur', 'guwahati', 'kochi',
  'udaipur', 'jodhpur', 'pushkar', 'jaisalmer', 'mysore', 'mysuru', 'coimbatore', 'visakhapatnam',
  'nagpur', 'nashik', 'thiruvananthapuram', 'vijayawada', 'madurai', 'haridwar', 'rishikesh',
  'shimla', 'manali', 'jammu', 'srinagar', 'agartala', 'shillong', 'gangtok', 'imphal', 'puducherry',
]);

export const CITY_SLUG_ALIASES = {
  bangalore: 'bengaluru',
  mysore: 'mysuru',
  gurgaon: 'gurugram',
  'delhi-ncr': 'delhi',
  pondicherry: 'puducherry',
  allahabad: 'prayagraj',
};

const STATE_REGION_MAP = {
  'Delhi (NCT)': 'North India',
  'Haryana': 'North India',
  'Punjab': 'North India',
  'Chandigarh (UT)': 'North India',
  'Himachal Pradesh': 'North India',
  'Uttarakhand': 'North India',
  'Uttar Pradesh': 'North India',
  'Jammu & Kashmir (UT)': 'North India',
  'Ladakh (UT)': 'North India',
  'Rajasthan': 'West India',
  'Gujarat': 'West India',
  'Maharashtra': 'West India',
  'Goa': 'West India',
  'Dadra & Nagar Haveli and Daman & Diu (UT)': 'West India',
  'Madhya Pradesh': 'Central India',
  'Chhattisgarh': 'Central India',
  'Karnataka': 'South India',
  'Telangana': 'South India',
  'Andhra Pradesh': 'South India',
  'Tamil Nadu': 'South India',
  'Kerala': 'South India',
  'Puducherry (UT)': 'South India',
  'West Bengal': 'East India',
  'Bihar': 'East India',
  'Jharkhand': 'East India',
  'Odisha': 'East India',
  'Assam': 'Northeast India',
  'Arunachal Pradesh': 'Northeast India',
  'Manipur': 'Northeast India',
  'Meghalaya': 'Northeast India',
  'Mizoram': 'Northeast India',
  'Nagaland': 'Northeast India',
  'Sikkim': 'Northeast India',
  'Tripura': 'Northeast India',
  'Andaman & Nicobar Islands (UT)': 'Island Territories',
  'Lakshadweep (UT)': 'Island Territories',
};

export function normalizeStateSlug(stateName = '') {
  return String(stateName)
    .replace(/\(UT\)|\(NCT\)/gi, '')
    .replace(/&/g, 'and')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

const RAW_DEFAULT_UPDATED = '2026-12-03';
const seenSlugs = new Set();

/**
 * Normalized, deduplicated registry of all 1,063 Indian cities with state, UT, and region metadata.
 */
export const ENRICHED_CITIES_1063 = [];
const CITY_BY_SLUG = new Map();
const STATES_MAP = new Map();

for (const city of INDIAN_CITIES_1063) {
  const slug = String(city.slug || '').toLowerCase().trim();
  if (!slug || seenSlugs.has(slug)) continue;
  seenSlugs.add(slug);

  const stateName = String(city.state || '').trim();
  const stateSlug = normalizeStateSlug(stateName);
  const isUnionTerritory = /\((UT|NCT)\)/i.test(stateName);
  const region = STATE_REGION_MAP[stateName] || 'India';
  const regionalCtx = STATE_REGIONAL_CONTEXT[stateName] || {};
  const primaryHub = regionalCtx.primaryHub || stateName.replace(/\s*\([^)]*\)/g, '').trim();
  const isTier1Hub = TIER_1_INDEXABLE_CITY_SLUGS.has(slug);

  const cityDescription = isTier1Hub
    ? `Book verified live singers, wedding bands, DJs, and instrumental musicians in ${city.name}, ${stateName}. Direct performer rates with 0% middleman commission, verified live showreels, and local/hub sound rider support.`
    : `Discover verified live entertainment for weddings, private house parties, and corporate events in ${city.name} (${stateName}, ${region}), served by verified artists from ${primaryHub} with transparent direct pricing and Arrival Guarantee.`;

  const record = {
    id: city.id,
    name: city.name,
    slug,
    state: stateName,
    stateSlug,
    isUnionTerritory,
    region,
    primaryHub,
    cityDescription,
    seoTitle: `Book Live Singers, Bands & DJs in ${city.name}, ${stateName.replace(/\s*\([^)]*\)/g, '')} | Magnevents`,
    seoDescription: `Hire verified live singers, acoustic duos, live bands, and DJs in ${city.name} (${stateName}). Direct artist booking with 0% agency fee and Artist Arrival Guarantee.`,
    canonicalUrl: `https://www.magnevents.in/artists/${slug}`,
    legacyCityUrl: `https://www.magnevents.in/city/${slug}`,
    isTier1Hub,
    indexingEligibleBase: isTier1Hub,
    lastUpdated: RAW_DEFAULT_UPDATED,
  };

  ENRICHED_CITIES_1063.push(record);
  CITY_BY_SLUG.set(slug, record);

  if (!STATES_MAP.has(stateSlug)) {
    STATES_MAP.set(stateSlug, {
      name: stateName,
      cleanName: stateName.replace(/\s*\([^)]*\)/g, '').trim(),
      slug: stateSlug,
      isUnionTerritory,
      region,
      primaryHub,
      cities: [],
    });
  }
  STATES_MAP.get(stateSlug).cities.push(record);
}

// Register canonical aliases pointing cleanly to the canonical 1063 records
for (const [aliasSlug, canonicalSlug] of Object.entries(CITY_SLUG_ALIASES)) {
  if (!CITY_BY_SLUG.has(aliasSlug) && CITY_BY_SLUG.has(canonicalSlug)) {
    CITY_BY_SLUG.set(aliasSlug, {
      ...CITY_BY_SLUG.get(canonicalSlug),
      aliasRequested: aliasSlug,
    });
  }
}

export const ALL_STATES_LIST = Array.from(STATES_MAP.values()).sort((a, b) => a.name.localeCompare(b.name));

export function getEnrichedCityBySlug(rawSlug) {
  if (!rawSlug) return null;
  const clean = String(rawSlug).toLowerCase().trim();
  const found = CITY_BY_SLUG.get(clean);
  if (found) return found;
  const base = getBaseCityBySlug(clean);
  if (base) return CITY_BY_SLUG.get(base.slug) || null;
  return null;
}

export function getStateBySlug(rawStateSlug) {
  if (!rawStateSlug) return null;
  return STATES_MAP.get(String(rawStateSlug).toLowerCase().trim()) || null;
}

/**
 * Matches real verified artists serving a given city using direct city match,
 * 100km cluster proximity, or state/regional hub coverage.
 * Never invents artist counts or fake performers.
 */
export function filterVerifiedArtistsForCity(cityRecord, artistsPool = []) {
  if (!cityRecord || !Array.isArray(artistsPool)) return { exactMatches: [], nearbyMatches: [], availableCategories: [], availableGenres: [] };

  const cityNameLower = cityRecord.name.toLowerCase();
  const aliasLower = (cityRecord.aliasRequested || '').replace(/-/g, ' ');
  const exactMatches = [];
  const nearbyMatches = [];

  for (const artist of artistsPool) {
    const artistCity = String(artist.city || '').toLowerCase().trim();
    if (!artistCity) continue;

    if (artistCity === cityNameLower || (aliasLower && artistCity === aliasLower) || artistCity.includes(cityNameLower)) {
      exactMatches.push(artist);
    } else if (
      isNearbyLocation(artistCity, cityNameLower) ||
      (aliasLower && isNearbyLocation(artistCity, aliasLower)) ||
      (cityRecord.primaryHub && cityRecord.primaryHub.toLowerCase().includes(artistCity))
    ) {
      nearbyMatches.push(artist);
    }
  }

  const combined = [...exactMatches, ...nearbyMatches];
  const genreSet = new Set();
  const availableCategories = [];

  for (const cat of SEO_CATEGORIES) {
    const matched = combined.filter((a) => matchesArtistCategory(a, cat));
    if (matched.length > 0) {
      availableCategories.push({
        slug: cat.slug,
        shortSlug: cat.shortSlug,
        name: cat.name,
        count: matched.length,
        priceRange: cat.priceRange,
      });
    }
  }

  for (const artist of combined) {
    const subParts = String(artist.sub_category || artist.subCategory || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of subParts) genreSet.add(s);
    if (Array.isArray(artist.sub_categories)) {
      for (const s of artist.sub_categories) {
        if (s) genreSet.add(String(s).trim());
      }
    }
  }

  const regionalCtx = STATE_REGIONAL_CONTEXT[cityRecord.state] || null;
  const localInventoryEligible =
    exactMatches.length > 0 ||
    (cityRecord.isTier1Hub && nearbyMatches.length > 0) ||
    Boolean(cityRecord.isTier1Hub && regionalCtx && combined.length > 0);
  const touringFallbackArtists = combined.length === 0 ? artistsPool.slice(0, 8) : [];

  return {
    exactMatches,
    nearbyMatches,
    allServingArtists: combined,
    touringFallbackArtists,
    artistCount: exactMatches.length,
    servingCount: combined.length,
    hasLocalInventory: combined.length > 0,
    localInventoryEligible,
    availableCategories,
    availableGenres: Array.from(genreSet),
    indexingEligible: true,
  };
}

export function getCityAuditSummary() {
  const seen = new Set();
  let missingStateCount = 0;
  let duplicateCount = 0;

  for (const c of INDIAN_CITIES_1063) {
    if (seen.has(c.slug)) duplicateCount += 1;
    seen.add(c.slug);
    if (!c.state) missingStateCount += 1;
  }

  return {
    totalSourceCities: INDIAN_CITIES_1063.length,
    uniqueVerifiedCities: ENRICHED_CITIES_1063.length,
    statesAndUTsCount: ALL_STATES_LIST.length,
    tier1IndexableCount: ENRICHED_CITIES_1063.filter((c) => c.isTier1Hub).length,
    duplicateCount,
    missingStateCount,
    nearbyClusterKeys: Object.keys(NEARBY_CITY_CLUSTERS).length,
  };
}
