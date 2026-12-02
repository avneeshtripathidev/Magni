import { defaultBlogs } from '@/app/blog-post/data';
import { getCanonicalArtistSlug } from '@/app/utils/nameFormatter';

// Cache at Edge CDN for 24 hours - 0.1ms execution time, near-zero Fluid CPU
export const revalidate = 86400;

export default async function sitemap() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');
  const now = new Date().toISOString();

  // 1. Core High-Priority Platform Routes (Only 200 OK indexable routes - NO redirects)
  const coreRoutes = [
    { route: '', priority: 1.0, changeFrequency: 'daily' },
    { route: '/artists', priority: 0.98, changeFrequency: 'daily' },
    { route: '/ai-search', priority: 0.90, changeFrequency: 'weekly' },
    { route: '/services', priority: 0.88, changeFrequency: 'weekly' },
    { route: '/pricing', priority: 0.88, changeFrequency: 'weekly' },
    { route: '/how-to-book', priority: 0.85, changeFrequency: 'weekly' },
    { route: '/why-choose', priority: 0.85, changeFrequency: 'weekly' },
    { route: '/gallery', priority: 0.80, changeFrequency: 'weekly' },
    { route: '/testimonials', priority: 0.80, changeFrequency: 'weekly' },
    { route: '/blog-post', priority: 0.85, changeFrequency: 'weekly' },
  ].map((item) => ({
    url: `${baseUrl}${item.route}`,
    lastModified: now,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  // 2. High-Intent National Keyword Routes (Unique search intents only - no duplicates)
  const nationalKeywordRoutes = [
    '/singers-near-me',
    '/live-singers-near-me',
    '/singer-booking-near-me',
    '/live-singer-for-party',
    '/professional-singer-booking',
    '/affordable-singer-for-wedding',
    '/female-singer-booking',
    '/male-singer-booking',
    '/bollywood-singer-for-event',
    '/sufi-singer-booking',
    '/acoustic-singer-booking',
    '/live-band-booking',
    '/guitarist-for-private-party',
    '/celebrity-singer-booking',
    '/wedding-singer-booking',
    '/live-band-for-wedding',
    '/sufi-night-for-wedding',
    '/mehndi-singer-booking',
    '/sangeet-singer-booking',
    '/haldi-ceremony-singer-booking',
    '/reception-live-music',
    '/engagement-party-singer',
    '/wedding-entertainment-packages',
    '/corporate-event-singer',
    '/live-band-for-corporate-event',
    '/office-party-entertainment',
    '/corporate-gala-live-music',
    '/annual-function-singer',
    '/product-launch-entertainment',
    '/singer-booking-price',
    '/wedding-singer-cost',
    '/live-band-booking-price',
    '/sufi-singer-booking-price',
    '/affordable-live-music-packages',
    '/singer-for-party-under-10000',
    '/singer-for-house-party',
    '/dj-booking-near-me',
    '/wedding-dj-booking',
    '/house-party-dj-booking',
    '/wedding-anchor-booking',
    '/corporate-event-anchor',
    '/standup-comedian-booking',
    '/magician-booking-near-me',
    '/qawwali-group-booking',
    '/ghazal-singer-booking',
    '/punjabi-singer-booking',
    '/bhajan-singer-booking',
    '/mata-ki-chowki-singer-booking'
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.88,
  }));

  // 3. Blog pages
  const staticBlogUrls = (defaultBlogs || []).map((b) => ({
    url: `${baseUrl}/blog-post/${b.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  // 4. Live Active Artists from Supabase (Strict canonical anonymized slugs - zero PII / UUIDs)
  let liveArtistUrls = [];
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ecwaqfsjajeidhslybdi.supabase.co';
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjd2FxZnNqYWplaWRoc2x5YmRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNzg1MjYsImV4cCI6MjA5MTc1NDUyNn0.0gUXo6hBYYwO94u6tsRYU33pfWOJiTHs8oQ5nG519eA';
    let res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,slug,public_alias,artist_no,is_live,updated_at&is_live=eq.true`, {
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`
      },
      next: { revalidate: 86400 }
    });
    if (!res.ok) {
      res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,alias,artist_no,is_live,updated_at&is_live=eq.true`, {
        headers: {
          'apikey': anonKey,
          'Authorization': `Bearer ${anonKey}`
        },
        next: { revalidate: 86400 }
      });
    }

    if (res.ok) {
      const artists = await res.json();
      const seen = new Set();
      for (const artist of artists) {
        const slug = getCanonicalArtistSlug(artist);
        if (slug && !seen.has(slug)) {
          seen.add(slug);
          liveArtistUrls.push({
            url: `${baseUrl}/artist/${slug}`,
            lastModified: artist.updated_at || now,
            changeFrequency: 'weekly',
            priority: 0.92,
          });
        }
      }
    }
  } catch (err) {
    console.error('Error fetching sitemap artists:', err.message);
  }

  return [...coreRoutes, ...nationalKeywordRoutes, ...staticBlogUrls, ...liveArtistUrls];
}
