import { permanentRedirect } from 'next/navigation';
import { parseLocationSlug } from '@/app/utils/seoUrlParser';

export const dynamic = 'force-dynamic'; // Primary redirect runs at Edge in middleware.js (zero ISR writes)

export async function generateMetadata({ params }) {
  const awaitedParams = await params;
  const parsed = parseLocationSlug(awaitedParams.event_slug);

  return {
    title: `Book ${parsed.formattedTitle} | Magnevents`,
    alternates: {
      canonical: `https://www.magnevents.in/${parsed.slug}`,
    },
  };
}

export default async function EventDiscoveryPage({ params }) {
  const awaitedParams = await params;
  const rawSlug = awaitedParams.event_slug || '';
  const parsed = parseLocationSlug(rawSlug);

  // Consolidate to primary canonical landing route
  permanentRedirect(`/${parsed.slug}`);
}
