import { cache } from 'react';
import { permanentRedirect, notFound } from 'next/navigation';
import SEOLandingPage from '@/app/components/common/SEOLandingPage';
import { generateOverview, generateServices, generateFAQs, generateRelatedLinks, getCityRegionalData } from '@/app/utils/seoTemplates';
import { getTopArtistsForSEO } from '@/app/utils/fetchTopArtists';
import { parseLocationSlug, MAJOR_CITIES_SET } from '@/app/utils/seoUrlParser';

export const revalidate = 604800; // Cache at Edge CDN for 7 days (slashes ISR Write Units across long-tail city pages)

const getCachedParsedSlug = cache((rawSlug) => parseLocationSlug(rawSlug));
const getCachedRegionalData = cache((city) => getCityRegionalData(city));

// Prerender top high-traffic ad & organic landing pages at build time (`0` runtime ISR writes); remaining routes cache 7 days on first hit
export async function generateStaticParams() {
  return [
    { location_slug: 'singer-in-delhi' },
    { location_slug: 'singer-in-mumbai' },
    { location_slug: 'singer-in-bengaluru' },
    { location_slug: 'singer-in-gurgaon' },
    { location_slug: 'singer-in-noida' },
    { location_slug: 'singer-in-jaipur' },
    { location_slug: 'singer-in-lucknow' },
    { location_slug: 'singer-in-chandigarh' },
    { location_slug: 'singer-in-pune' },
    { location_slug: 'singer-in-hyderabad' },
    { location_slug: 'singer-in-kolkata' },
    { location_slug: 'singer-in-ahmedabad' },
    { location_slug: 'wedding-singer-in-delhi' },
    { location_slug: 'wedding-singer-in-mumbai' },
    { location_slug: 'wedding-singer-in-jaipur' },
    { location_slug: 'dj-in-delhi' },
    { location_slug: 'dj-in-mumbai' },
    { location_slug: 'wedding-dj-in-delhi' },
    { location_slug: 'live-band-in-delhi' },
    { location_slug: 'live-band-in-mumbai' },
    { location_slug: 'live-band-in-pune' },
    { location_slug: 'wedding-singer-booking' },
    { location_slug: 'singers-near-me' },
    { location_slug: 'live-band-booking' },
    { location_slug: 'sufi-singer-booking' },
  ];
}

export async function generateMetadata({ params }) {
  const awaitedParams = await params;
  const parsed = getCachedParsedSlug(awaitedParams.location_slug);

  if (!parsed.isValidKeyword) {
    return {
      title: 'Page Not Found | Magnevents',
      robots: { index: false, follow: false, googleBot: { index: false, follow: false } }
    };
  }

  // Canonical consolidation for prefix variants
  let canonicalSlug = parsed.slug;
  if (canonicalSlug.startsWith('book-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('book-singer-in-', 'singer-in-');
  } else if (canonicalSlug.startsWith('live-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('live-singer-in-', 'singer-in-');
  } else if (canonicalSlug.startsWith('book-dj-in-')) {
    canonicalSlug = canonicalSlug.replace('book-dj-in-', 'dj-in-');
  } else if (canonicalSlug.startsWith('book-live-band-in-')) {
    canonicalSlug = canonicalSlug.replace('book-live-band-in-', 'live-band-in-');
  } else if (canonicalSlug.startsWith('hire-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('hire-singer-in-', 'singer-in-');
  }

  const reg = getCachedRegionalData(parsed.parsedCity);
  const displayTitle = `Book ${parsed.formattedTitle} | ${reg.stateName !== 'India' ? reg.stateName : 'India'} | Magnevents`;
  const metaDescription = `Book verified ${parsed.formattedTitle.toLowerCase()} starting from ₹5,999. Direct artist booking with 0% middleman fees and 100% Artist Arrival Guarantee across ${reg.cityName}, ${reg.stateName}.`;

  return {
    title: displayTitle.length > 65 ? `${parsed.formattedTitle} | Magnevents` : displayTitle,
    description: metaDescription,
    alternates: {
      canonical: `https://www.magnevents.in/${canonicalSlug}`,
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
      title: displayTitle,
      description: metaDescription,
      url: `https://www.magnevents.in/${canonicalSlug}`,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title: displayTitle,
      description: metaDescription
    }
  };
}

export default async function LocationServicePage({ params }) {
  const awaitedParams = await params;
  const rawSlug = awaitedParams.location_slug || '';
  const parsed = getCachedParsedSlug(rawSlug);

  if (MAJOR_CITIES_SET.has(parsed.slug)) {
    permanentRedirect(`/city/${parsed.slug}`);
  }

  // Canonical consolidation for prefix variants (301 Permanent Redirect)
  let canonicalSlug = parsed.slug;
  if (canonicalSlug.startsWith('book-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('book-singer-in-', 'singer-in-');
  } else if (canonicalSlug.startsWith('live-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('live-singer-in-', 'singer-in-');
  } else if (canonicalSlug.startsWith('book-dj-in-')) {
    canonicalSlug = canonicalSlug.replace('book-dj-in-', 'dj-in-');
  } else if (canonicalSlug.startsWith('book-live-band-in-')) {
    canonicalSlug = canonicalSlug.replace('book-live-band-in-', 'live-band-in-');
  } else if (canonicalSlug.startsWith('hire-singer-in-')) {
    canonicalSlug = canonicalSlug.replace('hire-singer-in-', 'singer-in-');
  }

  if (rawSlug !== canonicalSlug) {
    permanentRedirect(`/${canonicalSlug}`);
  }

  if (!parsed.isValidKeyword) {
    notFound();
  }

  // Fetch top 5 curated artists from the database for this category & city
  const topArtists = await getTopArtistsForSEO({
    category: parsed.parsedCategory,
    subCategory: parsed.parsedSubCategory,
    city: parsed.parsedCity,
    limit: 5
  });

  const reg = getCachedRegionalData(parsed.parsedCity);
  const overviewHtml = generateOverview(parsed.parsedCategory, parsed.parsedCity);
  const services = generateServices(parsed.parsedCategory, parsed.parsedCity);
  const faqs = generateFAQs(parsed.parsedCategory, parsed.parsedCity);
  const relatedLinks = generateRelatedLinks(parsed.parsedCategory, parsed.parsedCity);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "EntertainmentBusiness",
      "name": "Magnevents",
      "legalName": "Magnevents India",
      "url": "https://www.magnevents.in",
      "logo": "https://www.magnevents.in/logo.png",
      "image": "https://www.magnevents.in/og-image.jpg",
      "telephone": "+91 80765 15257",
      "email": "bookings@magnevents.in",
      "priceRange": "₹4,999 - ₹1,50,000+",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": reg.cityName,
        "addressRegion": reg.stateName,
        "addressCountry": "IN"
      },
      "areaServed": [
        reg.cityName,
        reg.stateName,
        ...reg.hubs,
        "India"
      ],
      "sameAs": [
        "https://www.instagram.com/magnevents.in"
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `Best ${parsed.formattedTitle} in ${reg.cityName}`,
      "description": `Book verified ${parsed.formattedTitle} directly with 0% agency fees and 100% Artist Arrival Guarantee across ${reg.cityName}, ${reg.stateName}.`,
      "url": `https://www.magnevents.in/${parsed.slug}`
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "name": `Book ${parsed.formattedTitle}`,
      "serviceType": parsed.parsedCategory,
      "description": `Direct artist booking marketplace for verified ${parsed.formattedTitle.toLowerCase()} with 0% middleman fees and guaranteed on-time performance in ${reg.cityName}.`,
      "provider": {
        "@type": "EntertainmentBusiness",
        "name": "Magnevents",
        "url": "https://www.magnevents.in",
        "telephone": "+91 80765 15257"
      },
      "areaServed": `${reg.cityName}, ${reg.stateName}`,
      "offers": {
        "@type": "AggregateOffer",
        "priceCurrency": "INR",
        "lowPrice": "4999",
        "highPrice": "150000",
        "offerCount": "250",
        "availability": "https://schema.org/InStock"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer
        }
      }))
    },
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
          "name": reg.cityName,
          "item": `https://www.magnevents.in/city/${parsed.parsedCity.toLowerCase().replace(/[\s_]+/g, '-')}`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": `Book ${parsed.parsedCategory} in ${reg.cityName}`,
          "item": `https://www.magnevents.in/${parsed.slug}`
        }
      ]
    }
  ];

  return (
    <SEOLandingPage 
      locationSlug={parsed.slug}
      heroTitle={`Top ${parsed.formattedTitle}`}
      heroSubtitle={`Book verified performers directly for your next grand event.`}
      schema={schema}
      category={parsed.parsedCategory}
      city={parsed.parsedCity}
      subCategory={parsed.parsedSubCategory}
      topArtists={topArtists}
      overviewHtml={overviewHtml}
      services={services}
      faqs={faqs}
      relatedLinks={relatedLinks}
    />
  );
}
