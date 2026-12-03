import { formatArtistDisplayName, getCanonicalArtistSlug, sanitizePublicBio } from './nameFormatter.js';

/**
 * Column projection when `public_alias` & `slug` exist on `public.artists` / `public_artists_view`.
 * STRICTLY EXCLUDES `name`, `stage_name`, `email`, `phone_no`, `phone_no_alt`,
 * `contact_person`, `address`, `locality`, and social URLs/handles.
 */
export const SAFE_PUBLIC_ARTIST_COLUMNS_V2 =
  'id, artist_no, slug, public_alias, category, sub_category, sub_categories, performing_language, languages, city, state, price_min, price_max, original_price, exclusive_price, successful_bookings, rating, bio, cover_image_url, cloudflare_video_url, video_url, is_featured, is_trending, is_artist_of_month, is_live, created_at, artist_images(image_url)';

/**
 * Pre-migration safe fallback projection (uses anonymized `alias` while `public_alias` column
 * awaits SQL execution, STILL strictly excluding `name`, `stage_name`, and all PII columns).
 */
export const SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY =
  'id, artist_no, alias, category, sub_category, sub_categories, performing_language, languages, city, state, price_min, price_max, original_price, exclusive_price, successful_bookings, rating, bio, cover_image_url, cloudflare_video_url, video_url, is_featured, is_trending, is_artist_of_month, is_live, created_at, artist_images(image_url)';

let detectedPublicCols = null; // null = unknown, true = v2 (`public_alias, slug`), false = legacy (`alias` only)

export function isMissingColumnOrViewError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('public_alias') ||
    msg.includes('public_artists_view') ||
    msg.includes('column artists.slug does not exist')
  );
}

/**
 * Runs a public `artists` query using PII-free select projections:
 * tries `public_alias, slug` first and falls back cleanly to `alias` (no `name`, no PII)
 * if migration 018 DDL hasn't been executed yet.
 */
export async function runSafeArtistQuery(supabaseClient, buildQueryFn) {
  const tryCols =
    detectedPublicCols === false
      ? [SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY]
      : [SAFE_PUBLIC_ARTIST_COLUMNS_V2, SAFE_PUBLIC_ARTIST_COLUMNS_LEGACY];

  let lastRes = { data: null, error: null, count: 0 };

  for (const cols of tryCols) {
    const res = await buildQueryFn(cols);
    lastRes = res;
    if (!res.error) {
      detectedPublicCols = cols === SAFE_PUBLIC_ARTIST_COLUMNS_V2;
      return res;
    }
    if (!isMissingColumnOrViewError(res.error)) {
      return res;
    }
    detectedPublicCols = false;
  }

  return lastRes;
}

/**
 * Normalizes a raw DB row into a guaranteed PII-free public artist payload.
 */
export function sanitizePublicArtistRow(row) {
  if (!row || typeof row !== 'object') return null;
  const publicAlias = formatArtistDisplayName(row.public_alias || row.alias);
  const slug = getCanonicalArtistSlug({
    slug: row.slug,
    public_alias: publicAlias,
    alias: publicAlias,
    artist_no: row.artist_no,
  });

  return {
    id: row.id,
    artist_no: row.artist_no,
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
