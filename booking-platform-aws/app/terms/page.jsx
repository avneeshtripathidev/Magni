import Link from 'next/link';
import '@/app/seo-pages.css';

export const metadata = {
  title: 'Terms of Service | Magnevents',
  description:
    'Read the Magnevents Terms of Service governing direct live singer, band, DJ, and artist bookings, pricing transparency, and Artist Arrival Guarantee.',
  alternates: {
    canonical: 'https://www.magnevents.in/terms',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TermsOfServicePage() {
  return (
    <main className="city-landing-page" style={{ minHeight: '80vh', padding: '110px 20px 72px' }}>
      <article style={{ maxWidth: '860px', margin: '0 auto', background: '#fff', border: '1px solid #D8C4B7', borderRadius: '18px', padding: '36px 28px', color: '#29272A' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.85rem', marginBottom: '14px', color: '#6b5e59' }}>
          <Link href="/" style={{ color: '#7E3044', textDecoration: 'none', fontWeight: 600 }}>Home</Link> / <span>Terms of Service</span>
        </nav>

        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', fontWeight: 800, marginBottom: '10px' }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '0.9rem', color: '#6b5e59', marginBottom: '24px' }}>
          Effective Date: December 3, 2026 · Magnevents Direct Entertainment Marketplace
        </p>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>1. Direct-to-Artist Booking Model</h2>
          <p>
            Magnevents connects event organizers directly with vetted live singers, bands, DJs, and entertainers with 0%
            middleman commission. Displayed price tiers reflect typical artist starting rates and vary by lineup size,
            technical sound setup, event duration, peak season dates, and inter-city travel distance.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>2. Availability Confirmation & Sound Riders</h2>
          <p>
            Submitted inquiries check real-time performer calendars. A date is locked only after booking confirmation and
            agreed advance milestones. Hosts and venues must comply with local municipal sound curfews (typically 10:00 PM
            for outdoor amplified setups) and provide safe stage access for scheduled soundchecks.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>3. 100% Artist Arrival Guarantee</h2>
          <p>
            For confirmed bookings, performers schedule arrival prior to showtime for soundchecks. In the event of unforeseen
            artist illness or force majeure emergency, Magnevents coordinates an approved standby replacement performer of
            comparable caliber subject to event terms.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>4. Permitted Use of Platform Content</h2>
          <p>
            All curated media, verified showreels, software code, and directory listings remain the intellectual property of
            Magnevents and participating artists. Automated bulk scraping or abusive traffic targeting private endpoints is prohibited.
          </p>
        </section>

        <section style={{ lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>5. Support & Inquiries</h2>
          <p>
            For booking agreements or support, reach our concierge desk at{' '}
            <a href="mailto:bookings@magnevents.in" style={{ color: '#7E3044', fontWeight: 600 }}>bookings@magnevents.in</a>{' '}
            or <a href="tel:+918076515257" style={{ color: '#7E3044', fontWeight: 600 }}>+91 80765 15257</a>.
          </p>
        </section>
      </article>
    </main>
  );
}
