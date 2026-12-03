import { cache } from 'react';
import { supabasePublic } from '@/app/utils/supabasePublic';
import { findArtistBySlugOrId } from '@/app/utils/artistLookup';
import { sanitizePublicArtistRow } from '@/app/utils/publicArtistQuery';

const CLOUDFLARE_BASE =
  process.env.NEXT_PUBLIC_CLOUDFLARE_BASE_URL ||
  'https://customer-placeholder.cloudflarestream.com/';

function constructCloudflareUrl(url) {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${CLOUDFLARE_BASE}${url}/watch`;
}

/**
 * Deduplicated per-request lookup shared between ArtistLayout (`generateMetadata` + layout)
 * and ArtistProfilePage. Returns ONLY PII-free sanitized artist fields (`public_alias`, `slug`, scrubbed `bio`).
 */
export const getCachedArtistProfile = cache(async (rawId) => {
  if (!rawId) return null;
  try {
    const raw = await findArtistBySlugOrId(supabasePublic, rawId);
    return sanitizePublicArtistRow(raw);
  } catch (err) {
    console.error('[artistProfileData] getCachedArtistProfile error:', err?.message || err);
    return null;
  }
});

/**
 * Fetches performance videos for the resolved artist with a strict cap for fast SSR.
 */
export async function fetchArtistStageVideos(artist) {
  if (!artist) return [];

  const allVids = [];
  if (artist.cloudflare_video_url) {
    const cfUrls = artist.cloudflare_video_url
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    cfUrls.forEach((url, idx) => {
      allVids.push({ id: `cf-${idx}`, video_url: constructCloudflareUrl(url) });
    });
  }

  const searchTerm = (artist.public_alias || artist.alias || '')
    .replace(/[%_,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let dbVids = [];
  if (searchTerm.length >= 2) {
    try {
      const { data, error } = await supabasePublic
        .from('service_videos')
        .select('id, topic, category, video_url')
        .or(`user_name.ilike.%${searchTerm}%,artistName.ilike.%${searchTerm}%`)
        .limit(12);

      if (!error && Array.isArray(data)) {
        dbVids = data;
      }
    } catch (err) {
      console.error('[artistProfileData] fetchArtistStageVideos error:', err?.message || err);
    }
  }

  if (dbVids.length > 0) {
    allVids.push(...dbVids);
  } else if (artist.video_url) {
    const ytUrls = artist.video_url
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    ytUrls.forEach((url, idx) => {
      allVids.push({ id: `yt-${idx}`, video_url: url });
    });
  }

  return allVids;
}
