import { cache } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ArtistSeoDirectoryView from '@/app/components/seo/ArtistSeoDirectoryView';
import { getLiveArtistsPool } from '@/app/utils/fetchTopArtists';
import { STATE_REGIONAL_CONTEXT } from '@/app/utils/seoTemplates';
import { getStateBySlug, ALL_STATES_LIST, filterVerifiedArtistsForCity } from '@/lib/seo/indianCitiesRegistry';

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const getCachedPool = cache(async () => getLiveArtistsPool());

export async function generateMetadata({ params }) {
  const awaited = await params;
  const state = getStateBySlug(awaited?.state_slug);
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');

  if (!state) {
    return { title: 'State Not Found | Magnevents', robots: { index: false, follow: false } };
  }

  const title = `Book Live Singers, Bands & DJs in ${state.cleanName} | Magnevents`;
  const description = `Explore verified live singers, wedding bands, DJs, and instrumental musicians across ${state.cities.length} cities in ${state.name} (${state.region}). 0% commission direct artist booking.`;
  const canonical = `${baseUrl}/states/${state.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: { title, description, url: canonical, type: 'website', images: ['/og-image.jpg'] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function StateDirectoryPage({ params }) {
  const awaited = await params;
  const state = getStateBySlug(awaited?.state_slug);
  if (!state) {
    notFound();
  }

  const baseUrl = 'https://www.magnevents.in';
  const pool = await getCachedPool();
  const stateHubs = STATE_REGIONAL_CONTEXT[state.name]?.hubs || [];

  const matchedArtists = pool.filter((a) => {
    const aState = String(a.state || '').toLowerCase();
    const aCity = String(a.city || '').toLowerCase();
    return (
      aState.includes(state.cleanName.toLowerCase()) ||
      stateHubs.some((h) => aCity.includes(h.toLowerCase())) ||
      state.cities.some((c) => aCity.includes(c.name.toLowerCase()))
    );
  });

  const regionalCtx = STATE_REGIONAL_CONTEXT[state.name] || {};
  const tier1Cities = state.cities.filter((c) => c.isTier1Hub);
  const displayCities = tier1Cities.length > 0 ? tier1Cities : state.cities.slice(0, 12);

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
        { '@type': 'ListItem', position: 2, name: 'Artists', item: `${baseUrl}/artists` },
        { '@type': 'ListItem', position: 3, name: state.cleanName, item: `${baseUrl}/states/${state.slug}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `Live Artists & Musicians in ${state.name}`,
      description: `Directory of verified cities and performers served across ${state.name}.`,
      url: `${baseUrl}/states/${state.slug}`,
    },
  ];

  return (
    <>
      <ArtistSeoDirectoryView
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Artists', href: '/artists' },
          { name: state.name },
        ]}
        badge={`${state.region} • ${state.cities.length} Verified Cities`}
        h1={`Book Live Singers, Bands & DJs in ${state.name}`}
        leadDescription={`Browse verified live singers, acoustic duos, wedding bands, and DJs serving celebrations across ${state.cities.length} covered cities in ${state.name}, coordinated directly from ${state.primaryHub}.`}
        cityName={state.cleanName}
        highlights={[
          `${state.cities.length} Covered Cities`,
          `Regional Hub: ${state.primaryHub}`,
          '0% Agency Markup',
          'Artist Arrival Guarantee',
        ]}
        categories={displayCities.slice(0, 12).map((c) => {
          const cityInv = filterVerifiedArtistsForCity(c, pool);
          return {
            name: `Artists in ${c.name}`,
            count: cityInv.servingCount,
            href: `/artists/${c.slug}`,
          };
        })}
        artists={matchedArtists.slice(0, 12)}
        artistsHeading={`Verified Performers Serving ${state.cleanName}`}
        logisticsNotes={[
          {
            title: `${state.cleanName} Event Transit`,
            body: regionalCtx.travelTransit || `Performers travel cleanly from ${state.primaryHub} with sound equipment coordination.`,
          },
          {
            title: 'Venues & Celebration Formats',
            body: regionalCtx.venues || `Supports weddings, farmhouse celebrations, college fests, and corporate events across ${state.cleanName}.`,
          },
        ]}
        relatedLinks={[
          ...ALL_STATES_LIST.filter((s) => s.slug !== state.slug).slice(0, 8).map((s) => ({
            label: s.cleanName,
            href: `/states/${s.slug}`,
          })),
        ]}
        schemas={schemas}
      />
      <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 18px 40px', background: '#F5F0E9' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#29272A', marginBottom: '10px' }}>
          All {state.cities.length} Verified Cities in {state.name}
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {state.cities.map((c) => (
            <Link
              key={c.slug}
              href={`/artists/${c.slug}`}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                background: '#fff',
                border: '1px solid #D8C4B7',
                fontSize: '0.82rem',
                color: '#29272A',
                textDecoration: 'none',
              }}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
