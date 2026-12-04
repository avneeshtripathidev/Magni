import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import ArtistSeoDirectoryView from '@/app/components/seo/ArtistSeoDirectoryView';
import { getLiveArtistsPool } from '@/app/utils/fetchTopArtists';
import { STATE_REGIONAL_CONTEXT } from '@/app/utils/seoTemplates';
import {
  ALL_STATES_LIST,
  ENRICHED_CITIES_1063,
  getEnrichedCityBySlug,
  filterVerifiedArtistsForCity,
} from '@/lib/seo/indianCitiesRegistry';
import { SEO_CATEGORIES, getSeoCategoryBySlug, matchesArtistCategory } from '@/lib/seo/seoCategoriesRegistry';

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const getCachedPool = cache(async () => getLiveArtistsPool());

export async function generateMetadata({ params }) {
  const awaited = await params;
  const rawSlug = String(awaited?.slug || '').toLowerCase().trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');

  const city = getEnrichedCityBySlug(rawSlug);
  if (city) {
    const canonical = `${baseUrl}/artists/${city.slug}`;
    return {
      title: city.seoTitle,
      description: city.seoDescription,
      alternates: { canonical },
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
      },
      openGraph: {
        title: city.seoTitle,
        description: city.seoDescription,
        url: canonical,
        type: 'website',
        images: ['/og-image.jpg'],
      },
      twitter: {
        card: 'summary_large_image',
        title: city.seoTitle,
        description: city.seoDescription,
      },
    };
  }

  const category = getSeoCategoryBySlug(rawSlug);
  if (category) {
    const canonical = `${baseUrl}/artists/${category.slug}`;
    return {
      title: category.seoTitle,
      description: category.seoDescription,
      alternates: { canonical },
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
      },
      openGraph: {
        title: category.seoTitle,
        description: category.seoDescription,
        url: canonical,
        type: 'website',
        images: ['/og-image.jpg'],
      },
      twitter: {
        card: 'summary_large_image',
        title: category.seoTitle,
        description: category.seoDescription,
      },
    };
  }

  return {
    title: 'Artists Directory | Magnevents',
    robots: { index: false, follow: false },
  };
}

export default async function ArtistSlugSeoPage({ params }) {
  const awaited = await params;
  const rawSlug = String(awaited?.slug || '').toLowerCase().trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');
  const pool = await getCachedPool();

  // 1. Check if slug resolves to one of the 1,063 Indian cities
  const city = getEnrichedCityBySlug(rawSlug);
  if (city) {
    if (rawSlug !== city.slug) {
      permanentRedirect(`/artists/${city.slug}`);
    }

    const inv = filterVerifiedArtistsForCity(city, pool);
    const regionalCtx = STATE_REGIONAL_CONTEXT[city.state] || {};

    const faqs = [
      {
        q: `How can I book verified live singers, bands, or DJs in ${city.name}?`,
        a: `Browse verified performers serving ${city.name} (${city.state}) directly on Magnevents. Submit your event date and budget via the inquiry form to receive direct quotes with 0% agency fee.`,
      },
      {
        q: `How many artist categories are available near ${city.name}?`,
        a: inv.availableCategories.length > 0
          ? `Currently ${inv.availableCategories.length} live categories have active verified coverage in and around ${city.name}: ${inv.availableCategories.map((c) => c.name).join(', ')}.`
          : `Regional performers from ${city.primaryHub} travel to ${city.name} for weddings, corporate galas, and private celebrations.`,
      },
      {
        q: `What are typical sound and arrival arrangements in ${city.name}?`,
        a: regionalCtx.travelTransit || `Verified artists coordinate arrival 90–120 minutes prior to showtime from ${city.primaryHub} with soundcheck and Artist Arrival Guarantee.`,
      },
    ];

    const stateCities = ENRICHED_CITIES_1063
      .filter((c) => c.stateSlug === city.stateSlug && c.slug !== city.slug && c.isTier1Hub)
      .slice(0, 6);

    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: `${baseUrl}/artists` },
          { '@type': 'ListItem', position: 3, name: city.name, item: `${baseUrl}/artists/${city.slug}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `Live Artist Booking in ${city.name}`,
        description: city.seoDescription,
        provider: {
          '@type': 'Organization',
          name: 'Magnevents',
          url: baseUrl,
        },
        areaServed: {
          '@type': 'City',
          name: city.name,
          containedInPlace: {
            '@type': 'AdministrativeArea',
            name: city.state,
          },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ];

    const logisticsNotes = [
      {
        title: `State & Hub Coverage (${city.state})`,
        body: regionalCtx.travelTransit || `Artists serving ${city.name} operate from ${city.primaryHub} (${city.region}) with coordinated travel and scheduled soundchecks.`,
      },
      {
        title: 'Local Venues & Celebration Formats',
        body: regionalCtx.venues || `Ideal for weddings, Sangeet ceremonies, house parties, birthdays, and corporate celebrations across ${city.name}.`,
      },
      {
        title: 'Sound & Performance Curfew',
        body: regionalCtx.curfew || `Outdoor amplified sound follows local 10:00 PM curfew rules; indoor banquet halls and unplugged acoustic acts extend cleanly.`,
      },
    ];

    return (
      <ArtistSeoDirectoryView
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Artists', href: '/artists' },
          { name: `${city.state}`, href: `/states/${city.stateSlug}` },
          { name: city.name },
        ]}
        badge={`${city.state} • ${city.region}`}
        h1={`Book Live Singers, Bands & DJs in ${city.name}`}
        leadDescription={city.cityDescription}
        cityName={city.name}
        highlights={[
          '0% Agency Commission',
          'Verified Showreels',
          `Regional Hub: ${city.primaryHub}`,
          inv.servingCount > 0
            ? `${inv.servingCount} Verified ${inv.servingCount === 1 ? 'Artist' : 'Artists'} Serving Area`
            : `Touring Coverage via ${city.primaryHub}`,
        ]}
        priceNote="Direct artist booking rates vary by artist roster, lineup size (solo acoustic ₹4,999+ vs full band ₹29,999+), and transit distance from hub."
        categories={
          inv.availableCategories.length > 0
            ? inv.availableCategories.map((c) => ({
                name: `${c.name} in ${city.name}`,
                count: c.count,
                priceRange: c.priceRange,
                href: `/artists/${city.slug}/${c.shortSlug}`,
              }))
            : SEO_CATEGORIES.slice(0, 6).map((c) => ({
                name: c.name,
                count: 0,
                priceRange: c.priceRange,
                href: `/artists/${c.slug}`,
              }))
        }
        genres={
          inv.availableGenres.length > 0
            ? inv.availableGenres
            : ['Bollywood', 'Sufi', 'Acoustic', 'Punjabi', 'Retro', 'Wedding Sangeet']
        }
        artists={
          inv.allServingArtists.length > 0
            ? inv.allServingArtists.slice(0, 12)
            : inv.touringFallbackArtists.slice(0, 8)
        }
        artistsHeading={
          inv.exactMatches.length > 0
            ? `Verified Artists Based in & Serving ${city.name}`
            : inv.allServingArtists.length > 0
              ? `Verified Regional Artists Available for ${city.name} (via ${city.primaryHub})`
              : `Verified Touring Performers Available for ${city.name} (via ${city.primaryHub})`
        }
        emptyInventoryNotice={
          inv.hasLocalInventory
            ? ''
            : `Verified local artists are expanding in ${city.name} (${city.state}). Below are vetted Magnevents touring & hub artists coordinated from ${city.primaryHub} who travel cleanly to ${city.name} with direct pricing.`
        }
        logisticsNotes={logisticsNotes}
        faqs={faqs}
        relatedLinks={[
          { label: `All Artists in ${city.state}`, href: `/states/${city.stateSlug}` },
          { label: `${city.name} Detailed Guide`, href: `/city/${city.slug}` },
          ...stateCities.map((sc) => ({ label: `Artists in ${sc.name}`, href: `/artists/${sc.slug}` })),
          { label: 'Explore Live Singers', href: '/artists/singers' },
          { label: 'Explore Wedding Bands', href: '/artists/wedding-bands' },
        ]}
        schemas={schemas}
      />
    );
  }

  // 2. Check if slug resolves to one of the supported service categories
  const category = getSeoCategoryBySlug(rawSlug);
  if (category) {
    if (rawSlug !== category.slug) {
      permanentRedirect(`/artists/${category.slug}`);
    }

    const matchedArtists = pool.filter((a) => matchesArtistCategory(a, category));
    const featuredCitySlugs = ['delhi', 'mumbai', 'jaipur', 'lucknow', 'pune', 'bengaluru', 'hyderabad', 'kolkata'];
    const featuredCities = featuredCitySlugs
      .map((s) => getEnrichedCityBySlug(s))
      .filter(Boolean);

    const faqs = [
      {
        q: `How much does it cost to book ${category.name} on Magnevents?`,
        a: `Typical direct performer rates for ${category.name} range around ${category.priceRange} depending on city, event format, and lineup size, with 0% agency commission added.`,
      },
      {
        q: `Which Indian cities can I book ${category.name} in?`,
        a: `Magnevents serves verified performers across Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Jaipur, Lucknow, Kolkata, and regional celebrations nationwide.`,
      },
    ];

    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: `${baseUrl}/artists` },
          { '@type': 'ListItem', position: 3, name: category.name, item: `${baseUrl}/artists/${category.slug}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: category.name,
        description: category.description,
        provider: { '@type': 'Organization', name: 'Magnevents', url: baseUrl },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ];

    return (
      <ArtistSeoDirectoryView
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Artists', href: '/artists' },
          { name: category.name },
        ]}
        badge="Verified Service Category"
        h1={`Book Verified ${category.name} Across India`}
        leadDescription={category.description}
        cityName="India"
        highlights={[
          '0% Middleman Commission',
          `Typical Range: ${category.priceRange}`,
          `${matchedArtists.length} Verified Performers Matched`,
          '100% Artist Arrival Guarantee',
        ]}
        priceNote={`Rates for ${category.name} typically fall within ${category.priceRange}, booked directly with performers with transparent sound rider planning.`}
        categories={featuredCities.map((fc) => ({
          name: `${category.name} in ${fc.name}`,
          count: matchedArtists.length,
          priceRange: category.priceRange,
          href: `/artists/${fc.slug}/${category.shortSlug}`,
        }))}
        genres={category.genreKeywords}
        artists={matchedArtists.slice(0, 16)}
        artistsHeading={`Top Verified ${category.name}`}
        faqs={faqs}
        relatedLinks={[
          ...SEO_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 10).map((c) => ({
            label: c.name,
            href: `/artists/${c.slug}`,
          })),
          ...ALL_STATES_LIST.slice(0, 8).map((st) => ({
            label: `${st.cleanName} Artists`,
            href: `/states/${st.slug}`,
          })),
        ]}
        schemas={schemas}
      />
    );
  }

  notFound();
}
