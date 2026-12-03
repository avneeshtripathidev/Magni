import { cookies } from 'next/headers';
import {
  SEO_ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
} from '@/lib/security/seoAdminAuth.mjs';
import { getCachedAuditSummary, runFullSeoAudit } from '@/lib/seo/seoAuditor.js';
import { ALL_STATES_LIST } from '@/lib/seo/indianCitiesRegistry.js';
import SeoCrawlerClient from './SeoCrawlerClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const metadata = {
  title: 'Internal SEO Crawler & Sitemap Operations | Magnevents',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function InternalSeoCrawlerPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SEO_ADMIN_COOKIE_NAME)?.value || '';
  const session = verifyAdminSessionToken(token);
  const authenticated = Boolean(session);

  let initialAudit = null;
  if (authenticated) {
    try {
      const cached = getCachedAuditSummary(process.cwd());
      initialAudit = cached.lastAudit || (await runFullSeoAudit({ projectRoot: process.cwd() }));
    } catch {
      initialAudit = null;
    }
  }

  const states = authenticated
    ? ALL_STATES_LIST.map((s) => ({ name: s.name, slug: s.slug, cityCount: s.cities.length }))
    : [];

  return (
    <SeoCrawlerClient
      initialAuthenticated={authenticated}
      initialAudit={initialAudit}
      initialStates={states}
    />
  );
}
