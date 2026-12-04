import { permanentRedirect } from 'next/navigation';
import { parseLocationSlug } from '@/app/utils/seoUrlParser';

export const revalidate = 86400; // Primary redirect runs at Edge in middleware.js; cache fallback redirect via ISR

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
