import { useState, useCallback } from 'react';
import { supabase } from '@database/connection/supabase';
import { buildCityFilter } from '@/app/utils/cityProximity';
import {
  runSafeArtistQuery,
  sanitizePublicArtistRow,
  SAFE_PUBLIC_ARTIST_COLUMNS_V2,
} from '@/app/utils/publicArtistQuery';

const CLOUDFLARE_BASE = process.env.NEXT_PUBLIC_CLOUDFLARE_BASE_URL || 'https://customer-placeholder.cloudflarestream.com/';

// Strict PII-free column whitelist — NEVER fetches name, stage_name, email, phone, address, or social handles
export const SAFE_ARTIST_PUBLIC_COLUMNS = SAFE_PUBLIC_ARTIST_COLUMNS_V2;

const clientArtistsCache = new Map();
const featuredCache = new Map();
const CACHE_TTL_MS = 30 * 1000; // 30s TTL so newly approved and live artists appear quickly

const constructCloudflareUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${CLOUDFLARE_BASE}${url}/watch`;
};

function getCategoryOrQuery(category) {
  if (!category || category === 'All') return null;
  const c = category.toLowerCase().trim();
  if (c.includes('dj')) {
    return 'category.ilike.%dj%,sub_category.ilike.%dj%';
  }
  if (c.includes('rap') || c.includes('hip-hop') || c.includes('hiphop')) {
    return 'category.ilike.%rap%,sub_category.ilike.%rap%,category.ilike.%hip%,sub_category.ilike.%hip%';
  }
  if (c.includes('singer')) {
    return 'category.ilike.%singer%,sub_category.ilike.%singer%,category.ilike.%vocalist%,sub_category.ilike.%vocalist%';
  }
  if (c.includes('band')) {
    return 'category.ilike.%band%,sub_category.ilike.%band%,category.ilike.%orchestra%';
  }
  if (c.includes('magic')) {
    return 'category.ilike.%magic%,sub_category.ilike.%magic%,category.ilike.%illusion%';
  }
  if (c.includes('anchor')) {
    return 'category.ilike.%anchor%,sub_category.ilike.%anchor%,category.ilike.%emcee%,category.ilike.%mc%';
  }
  if (c.includes('comed')) {
    return 'category.ilike.%comed%,sub_category.ilike.%comed%,category.ilike.%standup%';
  }
  if (c.includes('instrument')) {
    return 'category.ilike.%instrument%,sub_category.ilike.%instrument%,category.ilike.%guitar%,category.ilike.%flute%,category.ilike.%violin%,category.ilike.%sax%,category.ilike.%dhol%';
  }
  const clean = category.replace(/s$/i, '');
  return `category.ilike.%${clean}%,sub_category.ilike.%${clean}%`;
}

function formatArtistRecord(artist, selectedCity) {
  const safe = sanitizePublicArtistRow(artist);
  const isCitySelected = selectedCity && selectedCity !== 'All Cities';
  const artistCity = safe.city || '';
  const isExactLocal = isCitySelected && (artistCity.toLowerCase().includes(selectedCity.toLowerCase()) || selectedCity.toLowerCase().includes(artistCity.toLowerCase()));

  return {
    id: safe.id,
    artist_no: safe.artist_no,
    public_slug: safe.public_slug,
    public_code: safe.public_code,
    public_alias: safe.public_alias,
    alias: safe.public_alias,
    name: safe.public_alias,
    slug: safe.slug,
    category: safe.category,
    subCategory: safe.sub_category,
    city: safe.city,
    state: safe.state,
    languages: safe.performing_language || (Array.isArray(safe.languages) ? safe.languages.join(', ') : (safe.languages || 'Hindi, English')),
    priceMin: safe.price_min,
    priceMax: safe.price_max,
    originalPrice: safe.original_price,
    exclusivePrice: safe.exclusive_price,
    price: safe.price_min,
    successful_bookings: safe.successful_bookings,
    rating: safe.rating,
    isLocal: isExactLocal,
    isNearby: false,
    isTravelReady: false,
    travelNotice: null,
    img: safe.cover_image_url || safe.artist_images?.[0]?.image_url || null,
    galleryImages: [
      ...(safe.cover_image_url ? [safe.cover_image_url] : []),
      ...(safe.artist_images?.map(img => img.image_url).filter(Boolean) || [])
    ],
    cloudflareVideoUrls: safe.cloudflare_video_url ? safe.cloudflare_video_url.split(',').map(url => constructCloudflareUrl(url.trim())).filter(Boolean) : [],
    videoUrls: safe.video_url ? safe.video_url.split(',').map(url => url.trim()).filter(Boolean) : [],
    quote: safe.bio,
  };
}

export const useArtists = (itemsPerPage = 15) => {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState(null);
  const [fallbackNotice, setFallbackNotice] = useState(null);

  const fetchArtists = useCallback(async (page = 1, category = 'All', city = 'All Cities') => {
    const cacheKey = `${page}_${category}_${city}_${itemsPerPage}`.toLowerCase();
    const cached = clientArtistsCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      setArtists(cached.artists);
      setTotalPages(cached.totalPages);
      setFallbackNotice(cached.fallbackNotice || null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setFallbackNotice(null);

    try {
      const catOr = getCategoryOrQuery(category);
      const cityOr = buildCityFilter(city);

      const from = (page - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;

      let { data, count, error: queryError } = await runSafeArtistQuery(supabase, (cols) => {
        let q = supabase
          .from('artists')
          .select(cols, { count: 'exact' })
          .eq('is_live', true);
        if (catOr) q = q.or(catOr);
        if (cityOr) q = q.or(cityOr);
        return q
          .order('is_featured', { ascending: false, nullsLast: true })
          .order('is_trending', { ascending: false, nullsLast: true })
          .order('created_at', { ascending: false })
          .range(from, to);
      });

      if (queryError) {
        throw queryError;
      }

      // --- TIER 2: If 0 artists found in selected city & 100km radius, fallback to nationwide performers ---
      if ((!data || data.length === 0) && city !== 'All Cities') {
        const fallbackRes = await runSafeArtistQuery(supabase, (cols) => {
          let fq = supabase
            .from('artists')
            .select(cols, { count: 'exact' })
            .eq('is_live', true);
          if (catOr) fq = fq.or(catOr);
          return fq
            .order('is_featured', { ascending: false, nullsLast: true })
            .order('is_trending', { ascending: false, nullsLast: true })
            .order('created_at', { ascending: false })
            .range(from, to);
        });

        if (!fallbackRes.error && fallbackRes.data && fallbackRes.data.length > 0) {
          data = fallbackRes.data;
          count = fallbackRes.count;
        }
      }

      if (data) {
        const formattedArtists = data.map(artist => formatArtistRecord(artist, city, false));
        setArtists(formattedArtists);
        setFallbackNotice(null);
        const total = Math.ceil((count || 0) / itemsPerPage);
        setTotalPages(total || 1);
        clientArtistsCache.set(cacheKey, { 
          artists: formattedArtists, 
          totalPages: total || 1, 
          fallbackNotice: null, 
          timestamp: Date.now() 
        });
      }
    } catch (err) {
      console.error('Error fetching artists:', err);
      setError(err);
      setArtists([]);
      setTotalPages(1);
      setFallbackNotice(null);
    } finally {
      setLoading(false);
    }
  }, [itemsPerPage]);

  return { artists, loading, totalPages, fetchArtists, error, fallbackNotice };
};

export const useFeaturedArtists = (limit = 6) => {
  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFeatured = useCallback(async () => {
    const cached = featuredCache.get(limit);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      setFeaturedArtists(cached.data);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await runSafeArtistQuery(supabase, (cols) =>
        supabase
          .from('artists')
          .select(cols)
          .eq('is_featured', true)
          .eq('is_live', true)
          .limit(limit)
      );

      if (error) {
        console.warn('Failed to fetch featured artists from DB, using fallback.', error.message);
        return;
      }

      const formatArtistData = (artists) => artists.map(artist => {
        const safe = sanitizePublicArtistRow(artist);
        return {
          id: safe.id,
          artist_no: safe.artist_no,
          public_alias: safe.public_alias,
          alias: safe.public_alias,
          name: safe.public_alias,
          slug: safe.slug,
          category: safe.category,
          subCategory: safe.sub_category,
          city: safe.city,
          state: safe.state,
          languages: safe.performing_language || (Array.isArray(safe.languages) ? safe.languages.join(', ') : (safe.languages || 'Hindi, English')),
          successful_bookings: safe.successful_bookings,
          rating: safe.rating,
          bio: safe.bio,
          description: safe.bio ? (safe.bio.length > 95 ? safe.bio.substring(0, 92) + '...' : safe.bio) : 'Verified live performer available for private and corporate event bookings.',
          img: safe.cover_image_url || safe.artist_images?.[0]?.image_url || null,
        };
      });

      if (data && data.length > 0) {
        const formatted = formatArtistData(data);
        setFeaturedArtists(formatted);
        featuredCache.set(limit, { data: formatted, timestamp: Date.now() });
      } else {
        const { data: anyData } = await runSafeArtistQuery(supabase, (cols) =>
          supabase
            .from('artists')
            .select(cols)
            .eq('is_live', true)
            .limit(limit)
        );
          
        if (anyData && anyData.length > 0) {
          const formatted = formatArtistData(anyData);
          setFeaturedArtists(formatted);
          featuredCache.set(limit, { data: formatted, timestamp: Date.now() });
        } else {
          setFeaturedArtists([]);
        }
      }
    } catch (err) {
      console.error('Error fetching featured artists:', err);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  return { featuredArtists, loading, fetchFeatured };
};
