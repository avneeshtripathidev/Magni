import WeddingsExperience from '@/app/components/weddings/WeddingsExperience';
import { getTopArtistsForSEO } from '@/app/utils/fetchTopArtists';
import { TESTIMONIALS } from '@/app/constants';
import { supabase } from '@database/connection/supabase';

export const revalidate = 3600;

export const metadata = {
  title: 'Luxury Wedding Live Singers, Sufi Ensembles & Sangeet Bands | Magnevents',
  description:
    'Book verified wedding live singers, Sufi Qawwali ensembles, Bollywood live bands, and celebrity DJs across Delhi NCR, Mumbai, Udaipur, and Jaipur with 0% agency markup.',
  alternates: {
    canonical: 'https://www.magnevents.in/weddings',
  },
  openGraph: {
    title: 'Book Live Music for Royal Indian Weddings | Magnevents',
    description:
      '500+ vetted wedding vocalists, Sufi troupes, acoustic Mehendi duos, and Sangeet bands across India with a 100% Artist Arrival Guarantee.',
    url: 'https://www.magnevents.in/weddings',
    siteName: 'Magnevents',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Magnevents Luxury Wedding Entertainment',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
};

const FALLBACK_WEDDING_REELS = [
  {
    id: 'reel-sangeet',
    title: 'Royal Wedding Sangeet Live Band',
    category: 'Sangeet & Cocktail',
    artistName: 'Magnevents Sangeet Ensemble',
    topic: '5-Piece Live Stage Performance',
    poster: '/posters/wedding_band_original.webp',
    video_url: '/videos/terrace_sundowner_jam.mp4',
  },
  {
    id: 'reel-sufi',
    title: 'Candlelit Sufi & Ghazal Mehfil',
    category: 'Sufi Night',
    artistName: 'Sufi & Qawwali Collective',
    topic: 'Harmonium, Tabla & Live Vocals',
    poster: '/posters/ghazal_sufi_original.webp',
    video_url: '/videos/house_party_acoustic.mp4',
  },
  {
    id: 'reel-cocktail',
    title: 'Luxury Lawn & Cocktail Sundowner',
    category: 'Mehendi & Cocktail',
    artistName: 'Acoustic Fusion Duo',
    topic: 'Poolside & Lawn Soundcheck Reel',
    poster: '/posters/farmhouse_cocktail_original.webp',
    video_url: '/videos/terrace_sundowner_jam.mp4',
  },
];

const FALLBACK_WEDDING_PACKAGES = [
  {
    name: 'Intimate Mehfil',
    tagline: 'Curated for Mehendi, Haldi sundowners, and intimate family Sufi nights (30–100 guests).',
    price: '₹35,000 - ₹60,000',
    budgetMatch: '₹25,000 - ₹50,000',
    isVip: false,
    features: [
      'Verified Lead Vocalist + Acoustic / Sufi Accompaniment',
      'Up to 3 hours of tailored ceremony live sets',
      'Compact venue sound & wireless mic guidance',
      'Dedicated wedding concierge & 100% arrival cover',
    ],
  },
  {
    name: 'Grand Sangeet Gala',
    tagline: 'Our signature luxury setup for high-energy Sangeet nights and cocktail receptions (100–400 guests).',
    price: '₹75,000 - ₹1,50,000',
    budgetMatch: '₹50,000 - ₹1,00,000',
    isVip: true,
    features: [
      '5-Piece Celebrity Live Band or Master Sufi Ensemble',
      'Full sound engineer & stage technical rider check',
      'Custom couple entry & family medley coordination',
      'Priority standby artist & arrival guarantee',
    ],
  },
  {
    name: 'Royal Destination Weekend',
    tagline: 'End-to-end multi-ceremony entertainment curation for 2–3 day destination palace weddings.',
    price: '₹1,80,000+',
    budgetMatch: '₹2,50,000+',
    isVip: false,
    features: [
      'Dedicated artists across Haldi, Mehendi, Sangeet & Reception',
      'Headline Band + Sufi Night + Baraat Dhol & Wedding DJ',
      'On-site stage production & artist hospitality manager',
      '0% middleman commission with unified concierge contract',
    ],
  },
];

export default async function WeddingsPage() {
  const [artistsRes, videosRes, plansRes] = await Promise.allSettled([
    getTopArtistsForSEO({ category: 'All', limit: 12 }),
    supabase
      .from('service_videos')
      .select('id, topic, category, artistName, artistBio, video_url')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('pricing_plans')
      .select('id, name, price, copy, points, featured, is_live')
      .eq('is_live', true)
      .order('created_at', { ascending: true })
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

  const videos =
    dbVideos.length > 0
      ? dbVideos.slice(0, 3).map((v, idx) => ({
          id: v.id || `db-vid-${idx}`,
          title: v.topic || v.artistName || 'Wedding Live Performance',
          category: v.category || 'Wedding Showcase',
          artistName: v.artistName || 'Magnevents Artist',
          topic: v.artistBio || v.topic || 'Verified Stage Reel',
          poster: FALLBACK_WEDDING_REELS[idx % FALLBACK_WEDDING_REELS.length].poster,
          video_url: v.video_url || FALLBACK_WEDDING_REELS[idx % FALLBACK_WEDDING_REELS.length].video_url,
        }))
      : FALLBACK_WEDDING_REELS;

  const dbPlans =
    plansRes.status === 'fulfilled' && Array.isArray(plansRes.value?.data)
      ? plansRes.value.data
      : [];

  const packages =
    dbPlans.length >= 3
      ? dbPlans.map((p, idx) => ({
          name: p.name || FALLBACK_WEDDING_PACKAGES[idx].name,
          tagline: p.copy || FALLBACK_WEDDING_PACKAGES[idx].tagline,
          price: String(p.price || '').startsWith('₹') ? p.price : `₹${p.price}`,
          budgetMatch: FALLBACK_WEDDING_PACKAGES[idx]?.budgetMatch || '₹50,000 - ₹1,00,000',
          isVip: Boolean(p.featured) || idx === 1,
          features:
            Array.isArray(p.points) && p.points.length > 0
              ? p.points
              : FALLBACK_WEDDING_PACKAGES[idx].features,
        }))
      : FALLBACK_WEDDING_PACKAGES;

  const testimonials = [
    ...TESTIMONIALS.slice(0, 2).map((t) => ({
      ...t,
      occasion: 'Verified Wedding & Event Host',
    })),
    {
      name: 'Raghav & Meera Kapoor',
      time: 'Jaipur Palace Wedding',
      stars: 5,
      occasion: 'Sufi Night & Sangeet Band',
      text: 'The Sufi ensemble for our Mehfil and the 5-piece Bollywood band for Sangeet were extraordinary. Zero coordination stress and transparent direct fees.',
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Magnevents Luxury Wedding Live Entertainment',
    serviceType: 'Wedding Live Music, Singers, Sufi Ensembles & Bands',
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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WeddingsExperience
        initialArtists={artists}
        initialVideos={videos}
        initialPackages={packages}
        initialTestimonials={testimonials}
      />
    </>
  );
}
