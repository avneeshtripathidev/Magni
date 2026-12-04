import { formatArtistDisplayName, getCanonicalArtistSlug, sanitizePublicBio } from './nameFormatter.js';

/**
 * Column projection when migration 019 (`public_slug`, `public_code`, `public_alias`) exists.
 * STRICTLY EXCLUDES `name`, `stage_name`, `email`, `phone_no`, `phone_no_alt`,
 * `contact_person`, `address`, `locality`, and social URLs/handles.
 */
export const SAFE_PUBLIC_ARTIST_COLUMNS_V3 =
  'id, artist_no, public_slug, public_code, slug, public_alias, category, sub_category, sub_categories, performing_language, languages, city, state, price_min, price_max, original_price, exclusive_price, successful_bookings, rating, bio, cover_image_url, cloudflare_video_url, video_url, is_featured, is_trending, is_artist_of_month, is_live, created_at, artist_images(image_url)';

/**
 * Legacy 018 column projection (`public_alias` & `slug` without `public_slug`/`public_code`).
 */
export const SAFE_PUBLIC_ARTIST_COLUMNS_V2 =
  'id, artist_no, slug, public_alias, category, sub_category, sub_categories, performing_language, languages, city, state, price_min, price_max, original_price, exclusive_price, successful_bookings, rating, bio, cover_image_url, cloudflare_video_url, video_url, is_featured, is_trending, is_artist_of_month, is_live, created_at, artist_images(image_url)';

/**
 * Pre-migration safe fallback projection (uses anonymized `alias` while migrations
 * await SQL execution, STILL strictly excluding `name`, `stage_name`, and all PII columns).
 */
export const SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY =
  'id, artist_no, alias, category, sub_category, sub_categories, performing_language, languages, city, state, price_min, price_max, original_price, exclusive_price, successful_bookings, rating, bio, cover_image_url, cloudflare_video_url, video_url, is_featured, is_trending, is_artist_of_month, is_live, created_at, artist_images(image_url)';

let detectedSchemaLevel = null; // null | 'v3' | 'v2' | 'legacy'
let detectedAtMs = 0;
const SCHEMA_CACHE_TTL_MS = 60_000;

export function isMissingColumnOrViewError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('public_slug') ||
    msg.includes('public_code') ||
    msg.includes('public_alias') ||
    msg.includes('public_artists_view') ||
    msg.includes('column artists.slug does not exist')
  );
}

/**
 * Runs a public `artists` query using PII-free select projections:
 * tries V3 (`public_slug, public_code, public_alias, slug`) -> V2 -> LEGACY seamlessly.
 */
export async function runSafeArtistQuery(supabaseClient, buildQueryFn) {
  const now = Date.now();
  if (detectedSchemaLevel && detectedSchemaLevel !== 'v3' && now - detectedAtMs > SCHEMA_CACHE_TTL_MS) {
    detectedSchemaLevel = null;
  }

  let tryCols;
  if (detectedSchemaLevel === 'legacy') {
    tryCols = [SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY];
  } else if (detectedSchemaLevel === 'v2') {
    tryCols = [SAFE_PUBLIC_ARTIST_COLUMNS_V2, SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY];
  } else {
    tryCols = [
      SAFE_PUBLIC_ARTIST_COLUMNS_V3,
      SAFE_PUBLIC_ARTIST_COLUMNS_V2,
      SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY,
    ];
  }

  let lastRes = { data: null, error: null, count: 0 };

  for (const cols of tryCols) {
    const res = await buildQueryFn(cols);
    lastRes = res;
    if (!res.error) {
      detectedAtMs = Date.now();
      if (cols === SAFE_PUBLIC_ARTIST_COLUMNS_V3) detectedSchemaLevel = 'v3';
      else if (cols === SAFE_PUBLIC_ARTIST_COLUMNS_V2) detectedSchemaLevel = 'v2';
      else detectedSchemaLevel = 'legacy';
      return res;
    }
    if (!isMissingColumnOrViewError(res.error)) {
      return res;
    }
  }

  return lastRes;
}

/**
 * Normalizes a raw DB row into a guaranteed PII-free public artist payload.
 */
export function sanitizePublicArtistRow(row) {
  if (!row || typeof row !== 'object') return null;
  const publicCode = row.public_code ? String(row.public_code).trim().toUpperCase() : null;
  const rawPublicSlug =
    row.public_slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(row.public_slug).trim().toLowerCase())
      ? String(row.public_slug).trim().toLowerCase()
      : null;
  const publicAlias = formatArtistDisplayName({
    public_alias: row.public_alias,
    alias: row.alias,
    public_code: publicCode,
  });
  const slug = getCanonicalArtistSlug({
    public_slug: rawPublicSlug,
    slug: row.slug,
    public_alias: publicAlias,
    public_code: publicCode,
    alias: publicAlias,
    artist_no: row.artist_no,
  });

  return {
    id: row.id,
    artist_no: row.artist_no,
    public_slug: rawPublicSlug || slug,
    public_code: publicCode,
    public_alias: publicAlias,
    alias: publicAlias,
    slug,
    category: row.category || 'Performer',
    sub_category: row.sub_category || '',
    sub_categories: row.sub_categories || [],
    performing_language: row.performing_language || '',
    languages: row.languages || [],
    city: row.city || 'India',
    state: row.state || '',
    price_min: row.price_min ?? null,
    price_max: row.price_max ?? null,
    original_price: row.original_price ?? null,
    exclusive_price: row.exclusive_price ?? null,
    successful_bookings: Number(row.successful_bookings) || 0,
    rating: row.rating ?? 4.9,
    bio: sanitizePublicBio(row.bio || ''),
    cover_image_url: row.cover_image_url || null,
    cloudflare_video_url: row.cloudflare_video_url || null,
    video_url: row.video_url || null,
    is_featured: Boolean(row.is_featured),
    is_trending: Boolean(row.is_trending),
    is_artist_of_month: Boolean(row.is_artist_of_month),
    is_live: Boolean(row.is_live),
    created_at: row.created_at || null,
    artist_images: Array.isArray(row.artist_images) ? row.artist_images : [],
  };
}
