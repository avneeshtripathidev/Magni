import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import ArtistSeoDirectoryView from '@/app/components/seo/ArtistSeoDirectoryView';
import { getLiveArtistsPool } from '@/app/utils/fetchTopArtists';
import { STATE_REGIONAL_CONTEXT } from '@/app/utils/seoTemplates';
import { getEnrichedCityBySlug, filterVerifiedArtistsForCity } from '@/lib/seo/indianCitiesRegistry';
import { getSeoCategoryBySlug, matchesArtistCategory, SEO_CATEGORIES } from '@/lib/seo/seoCategoriesRegistry';

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const getCachedPool = cache(async () => getLiveArtistsPool());

function formatCategoryFallback(rawCategory) {
  const cat = (rawCategory || '').toLowerCase();
  if (cat.includes('dj')) return 'dj';
  if (cat.includes('band')) return 'live-band';
  if (cat.includes('comedian') || cat.includes('standup')) return 'comedian';
  if (cat.includes('magician')) return 'magician';
  if (cat.includes('anchor') || cat.includes('emcee')) return 'anchor';
  if (cat.includes('instrumentalist') || cat.includes('guitarist') || cat.includes('violinist')) return 'musician';
  return 'singer';
}

export async function generateMetadata({ params }) {
  const awaitedParams = await params;
  const seg1 = String(awaitedParams.slug || '').toLowerCase().trim();
  const seg2 = String(awaitedParams.city || '').toLowerCase().trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');

  const city = getEnrichedCityBySlug(seg1);
  const category = getSeoCategoryBySlug(seg2);

  if (city && category) {
    const pool = await getCachedPool();
    const cityInv = filterVerifiedArtistsForCity(city, pool);
    const matched = cityInv.allServingArtists.filter((a) => matchesArtistCategory(a, category));
    const isIndexable = city.isTier1Hub && matched.length > 0;
    const title = `Book ${category.name} in ${city.name} | ${city.state} | Magnevents`;
    const description = `Hire verified ${category.name.toLowerCase()} in ${city.name}, ${city.state}. Direct pricing (${category.priceRange}) with 0% agency commission & 100% Artist Arrival Guarantee.`;
    const canonical = `${baseUrl}/artists/${city.slug}/${category.shortSlug}`;

    return {
      title,
      description,
      alternates: { canonical },
      robots: {
        index: isIndexable,
        follow: true,
        googleBot: { index: isIndexable, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
      },
      openGraph: { title, description, url: canonical, type: 'website', images: ['/og-image.jpg'] },
      twitter: { card: 'summary_large_image', title, description },
    };
  }

  const targetCat = formatCategoryFallback(seg1);
  const targetSlug = `${targetCat}-in-${seg2}`;
  return {
    title: `Live Artists in ${seg2} | Magnevents`,
    alternates: { canonical: `${baseUrl}/${targetSlug}` },
  };
}

export default async function CategoryCityArtistPage({ params }) {
  const awaitedParams = await params;
  const seg1 = String(awaitedParams.slug || '').toLowerCase().trim();
  const seg2 = String(awaitedParams.city || '').toLowerCase().trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');

  // Combined modern route: /artists/<city>/<category> (e.g. /artists/delhi/singers)
  const city = getEnrichedCityBySlug(seg1);
  const category = getSeoCategoryBySlug(seg2);

  if (city && category) {
    if (seg1 !== city.slug || seg2 !== category.shortSlug) {
      permanentRedirect(`/artists/${city.slug}/${category.shortSlug}`);
    }

    const pool = await getCachedPool();
    const cityInv = filterVerifiedArtistsForCity(city, pool);
    const matched = cityInv.allServingArtists.filter((a) => matchesArtistCategory(a, category));
    const regionalCtx = STATE_REGIONAL_CONTEXT[city.state] || {};

    const faqs = [
      {
        q: `How much does it cost to hire ${category.name} in ${city.name}?`,
        a: `Verified ${category.name.toLowerCase()} serving ${city.name} typically range between ${category.priceRange} directly from performers with 0% middleman commission.`,
      },
      {
        q: `Does Magnevents coordinate sound and arrival for ${category.name} in ${city.name}?`,
        a: regionalCtx.travelTransit || `Performers arrive 90–120 minutes prior to event time with complete acoustic checks and 100% Artist Arrival Guarantee.`,
      },
    ];

    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: `${baseUrl}/artists` },
          { '@type': 'ListItem', position: 3, name: city.name, item: `${baseUrl}/artists/${city.slug}` },
          { '@type': 'ListItem', position: 4, name: category.name, item: `${baseUrl}/artists/${city.slug}/${category.shortSlug}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `${category.name} in ${city.name}`,
        description: category.description,
        areaServed: { '@type': 'City', name: city.name },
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
          { name: city.name, href: `/artists/${city.slug}` },
          { name: category.name },
        ]}
        badge={`${city.name} • ${category.name}`}
        h1={`Book Verified ${category.name} in ${city.name}`}
        leadDescription={`${category.description} Serving weddings, private parties, and corporate celebrations across ${city.name}, ${city.state}.`}
        cityName={city.name}
        highlights={[
          '0% Commission',
          `Range: ${category.priceRange}`,
          `${matched.length} Verified ${matched.length === 1 ? 'Match' : 'Matches'}`,
          'Artist Arrival Guarantee',
        ]}
        priceNote={`Rates for ${category.name} in ${city.name} start around ${category.priceRange} directly with performers.`}
        genres={category.genreKeywords}
        artists={matched.slice(0, 12)}
        artistsHeading={`Verified ${category.name} Serving ${city.name}`}
        emptyInventoryNotice={
          matched.length === 0
            ? `No active performers match "${category.name}" directly in ${city.name} right now. Request custom curation above or explore nearby categories in ${city.name}.`
            : ''
        }
        faqs={faqs}
        relatedLinks={[
          { label: `All Artists in ${city.name}`, href: `/artists/${city.slug}` },
          { label: `All ${category.name} in India`, href: `/artists/${category.slug}` },
          ...SEO_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 6).map((c) => ({
            label: `${c.name} in ${city.name}`,
            href: `/artists/${city.slug}/${c.shortSlug}`,
          })),
        ]}
        schemas={schemas}
      />
    );
  }

  // If invalid city+category combination -> notFound instead of broken loop
  if (seg1 && getEnrichedCityBySlug(seg1) && !category) {
    notFound();
  }

  // Preserve legacy route redirect (/artists/singer/delhi -> /singer-in-delhi)
  const targetCat = formatCategoryFallback(seg1 || 'singers');
  const targetSlug = `${targetCat}-in-${seg2 || 'delhi'}`;
  permanentRedirect(`/${targetSlug}`);
}
