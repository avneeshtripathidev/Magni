import { cache } from 'react';
import { supabase } from '@database/connection/supabase';
import { findArtistBySlugOrId } from '@/app/utils/artistLookup';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';
import { permanentRedirect, notFound } from 'next/navigation';

// Cache artist profiles via Edge ISR for 24 hours - eliminates repeated Fluid Compute execution
export const revalidate = 86400;

const ARTIST_LAYOUT_COLUMNS = 'id, name, alias, bio, artist_images(image_url), category, city, rating, successful_bookings, price_min, artist_no, is_live';

const getCachedArtist = cache(async (decodedId) => {
  try {
    return await findArtistBySlugOrId(supabase, decodedId, ARTIST_LAYOUT_COLUMNS);
  } catch (err) {
    console.error('Error in getCachedArtist:', err);
    return null;
  }
});

// Pre-render live artist profile shells at build time for 0ms runtime CPU
export async function generateStaticParams() {
  try {
    const { data } = await supabase
      .from('artists')
      .select('id, name, alias, artist_no')
      .eq('is_live', true)
      .limit(100);
    if (!data || data.length === 0) return [];
    const seen = new Set();
    const paramsList = [];
    for (const artist of data) {
      const slug = getCanonicalArtistSlug(artist);
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        paramsList.push({ id: slug });
      }
    }
    return paramsList;
  } catch (err) {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const awaitedParams = await params;
  const rawId = awaitedParams?.id || '';
  const decodedId = decodeURIComponent(rawId).trim();
  
  try {
    const data = await getCachedArtist(decodedId);

    if (!data) {
      return {
        title: 'Artist Not Found | Magnevents',
        robots: {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        },
      };
    }

    const name = formatArtistDisplayName(data?.name, data?.alias) || 'Live Artist';
    const description = data?.bio 
      ? data.bio.substring(0, 160) 
      : `Book ${name} (${data?.category || 'Live Performer'}) for your next event in ${data?.city || 'India'}. Direct artist booking with 0% middleman fees via Magnevents.`;
    const image = data?.artist_images?.[0]?.image_url || '/icon-512.png';
    const canonicalSlug = getCanonicalArtistSlug(data) || decodedId;

    return {
      title: `${name} | Book Live Singer & Performer | Magnevents`,
      description,
      alternates: {
        canonical: `https://www.magnevents.in/artist/${canonicalSlug}`,
      },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
      openGraph: {
        title: `${name} | Book Live Singer & Performer | Magnevents`,
        description,
        images: [image],
        url: `https://www.magnevents.in/artist/${canonicalSlug}`,
        type: 'profile'
      },
      twitter: {
        card: 'summary_large_image',
        title: `${name} | Book Live Singer & Performer | Magnevents`,
        description,
        images: [image],
      }
    };
  } catch (err) {
    console.error('Error generating artist metadata:', err);
    return {
      title: 'Artist Profile | Magnevents',
      robots: { index: false, follow: false }
    };
  }
}

export default async function ArtistLayout({ children, params }) {
  const awaitedParams = await params;
  const rawId = awaitedParams?.id || '';
  const decodedId = decodeURIComponent(rawId).trim();
  
  const data = await getCachedArtist(decodedId);

  // True HTTP 404 if artist does not exist (Eliminates Soft 404s and redirect chains)
  if (!data) {
    notFound();
  }

  // Enforce single canonical lowercase-kebab-case URL format: /artist/{canonicalSlug}
  // Automatically 301 redirects UUIDs, spaced aliases, uppercase variants, and unnormalized slugs
  const canonicalSlug = getCanonicalArtistSlug(data);
  if (canonicalSlug && decodedId !== canonicalSlug && rawId !== canonicalSlug) {
    permanentRedirect(`/artist/${canonicalSlug}`);
  }

  const name = formatArtistDisplayName(data?.name, data?.alias) || 'Live Artist';
  const image = data?.artist_images?.[0]?.image_url || '/icon-512.png';
  const bio = data?.bio || `Hire ${name}, a professional ${data?.category || 'artist'} from ${data?.city || 'India'} for your next event.`;

  const isBand = data?.category?.toLowerCase().includes('band') || false;
  const entityType = isBand ? 'PerformingGroup' : 'Person';

  const rating = Number(data?.rating) || 4.5;
  const reviewCount = Number(data?.successful_bookings) || 10;
  const hasReviews = (data?.successful_bookings && Number(data.successful_bookings) > 0) || (data?.rating && Number(data.rating) > 0);

  const artistUrl = `https://www.magnevents.in/artist/${canonicalSlug || decodedId}`;
  const priceMin = (data?.price_min && Number(data.price_min) > 0) ? String(data.price_min) : "5999";

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": entityType,
      "name": name,
      "description": bio,
      "image": image,
      "jobTitle": data?.category || "Live Performer",
      "url": artistUrl,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": data?.city || "Delhi NCR",
        "addressCountry": "IN"
      }
    },
    ...(hasReviews ? [{
      "@context": "https://schema.org",
      "@type": "Product",
      "name": `${name} - Live Performance & Event Booking`,
      "description": bio,
      "image": image,
      "category": data?.category || "Live Entertainment",
      "brand": {
        "@type": "Brand",
        "name": name
      },
      "offers": {
        "@type": "Offer",
        "priceCurrency": "INR",
        "price": priceMin,
        "availability": "https://schema.org/InStock",
        "url": artistUrl
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": rating.toFixed(1),
        "reviewCount": reviewCount,
        "bestRating": "5",
        "worstRating": "1"
      }
    }] : []),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://www.magnevents.in"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Artists",
          "item": "https://www.magnevents.in/artists"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": name,
          "item": artistUrl
        }
      ]
    }
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas) }}
      />
      {children}
    </>
  );
}

