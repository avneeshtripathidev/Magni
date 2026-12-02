import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import WeddingsExperience from '@/app/components/weddings/WeddingsExperience';
import { getTopArtistsForSEO } from '@/app/utils/fetchTopArtists';
import { supabasePublic } from '@/app/utils/supabasePublic';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-wed-display',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-wed-sans',
  display: 'swap',
});

export const dynamic = 'force-dynamic'; // Zero ISR writes; cached 24h at Vercel Edge CDN via next.config.js

export const metadata = {
  title: 'Royal Indian Wedding Live Singers, Sufi Mehfil & Sangeet Bands | Magnevents',
  description:
    'Book verified Indian wedding live singers, Sufi Qawwali ensembles, Haldi-Mehendi folk vocalists, Sangeet live bands, and Varmala flute artists directly with 0% agency commission.',
  alternates: {
    canonical: 'https://www.magnevents.in/weddings',
  },
  openGraph: {
    title: 'Royal Live Music for Your Grand Indian Wedding | Magnevents',
    description:
      '500+ verified wedding performers across Delhi-NCR, Jaipur, Udaipur, Mumbai, Lucknow & Goa. 0% agency markup and 100% Backup Artist Guarantee.',
    url: 'https://www.magnevents.in/weddings',
    siteName: 'Magnevents',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Magnevents Royal Contemporary Shadi Entertainment',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
};

const FALLBACK_WEDDING_REELS = [
  {
    id: 'reel-sangeet',
    title: 'Grand Sangeet Live Band Encore',
    category: 'Sangeet Stage',
    poster: '/posters/wedding_band_original.webp',
    video_url: '/videos/terrace_sundowner_jam.mp4',
  },
  {
    id: 'reel-sufi',
    title: 'Candlelit Sufi Qawwali Mehfil',
    category: 'Sufi Qawwali Night',
    poster: '/posters/ghazal_sufi_original.webp',
    video_url: '/videos/house_party_acoustic.mp4',
  },
  {
    id: 'reel-varmala',
    title: 'Bridal Varmala & Lawn Sundowner',
    category: 'Bridal Varmala Entry',
    poster: '/posters/farmhouse_cocktail_original.webp',
    video_url: '/videos/terrace_sundowner_jam.mp4',
  },
];

export default async function WeddingsPage() {
  const [artistsRes, videosRes] = await Promise.allSettled([
    getTopArtistsForSEO({ category: 'All', limit: 18 }),
    supabasePublic
      .from('service_videos')
      .select('id, topic, category, artistName, video_url')
      .order('created_at', { ascending: false })
      .limit(3),
  ]);

  const artists =
    artistsRes.status === 'fulfilled' && Array.isArray(artistsRes.value)
      ? artistsRes.value
      : [];

  const dbVideos =
    videosRes.status === 'fulfilled' && Array.isArray(videosRes.value?.data)
      ? videosRes.value.data
      : [];

  const reels =
    dbVideos.length > 0
      ? dbVideos.map((v, idx) => ({
          id: v.id || `db-reel-${idx}`,
          title: v.topic || v.artistName || FALLBACK_WEDDING_REELS[idx % 3].title,
          category: v.category || FALLBACK_WEDDING_REELS[idx % 3].category,
          poster: FALLBACK_WEDDING_REELS[idx % 3].poster,
          video_url: v.video_url || FALLBACK_WEDDING_REELS[idx % 3].video_url,
        }))
      : FALLBACK_WEDDING_REELS;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Magnevents Royal Indian Wedding Live Entertainment',
    serviceType: 'Indian Wedding Live Singers, Sufi Ensembles, Sangeet Bands & DJs',
    url: 'https://www.magnevents.in/weddings',
    provider: {
      '@type': 'Organization',
      name: 'Magnevents',
      url: 'https://www.magnevents.in',
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: '10000',
      highPrice: '250000',
    },
  };

  return (
    <div className={`${cormorant.variable} ${plusJakarta.variable}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WeddingsExperience initialArtists={artists} stageReels={reels} />
    </div>
  );
}
