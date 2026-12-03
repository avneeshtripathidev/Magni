import Link from 'next/link';
import '@/app/seo-pages.css';

export const metadata = {
  title: 'Privacy Policy | Magnevents',
  description:
    'Read the Magnevents Privacy Policy explaining how event organizers, artists, and website visitors data is handled securely with zero third-party data selling.',
  alternates: {
    canonical: 'https://www.magnevents.in/privacy',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="city-landing-page" style={{ minHeight: '80vh', padding: '110px 20px 72px' }}>
      <article style={{ maxWidth: '860px', margin: '0 auto', background: '#fff', border: '1px solid #D8C4B7', borderRadius: '18px', padding: '36px 28px', color: '#29272A' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.85rem', marginBottom: '14px', color: '#6b5e59' }}>
          <Link href="/" style={{ color: '#7E3044', textDecoration: 'none', fontWeight: 600 }}>Home</Link> / <span>Privacy Policy</span>
        </nav>

        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', fontWeight: 800, marginBottom: '10px' }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: '0.9rem', color: '#6b5e59', marginBottom: '24px' }}>
          Effective Date: December 3, 2026 · Applies to Magnevents Direct Artist Booking Platform
        </p>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>1. Information We Collect</h2>
          <p>
            When you submit an artist booking inquiry, request event availability, or contact Magnevents concierge,
            we collect only the event details you provide (such as your name, phone/WhatsApp number, email address,
            event date, city, venue type, and budget preferences) so we can coordinate confirmed performer availability.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>2. How We Use Information</h2>
          <p>
            Your booking inquiry details are used strictly to match verified performers, confirm logistics and technical
            sound riders, generate GST-compliant commercial proposals where requested, and uphold our 100% Artist Arrival Guarantee.
            Magnevents never sells your personal contact records to third-party telemarketers or data brokers.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>3. Artist Privacy & Contact Protection</h2>
          <p>
            Public performer pages display verified public aliases, stage genres, live showreels, and curated city availability
            while safeguarding personal artist contact details to ensure transparent, commission-free direct coordination through Magnevents.
          </p>
        </section>

        <section style={{ marginBottom: '22px', lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>4. Cookies, Analytics & Search Crawlers</h2>
          <p>
            Essential site security headers, caching, and anonymized performance telemetry help keep browsing fast and reliable.
            Authorized search engines and AI search systems are permitted strictly on public discovery pages, while all private
            inquiry APIs and internal management routes remain protected by server-side access controls.
          </p>
        </section>

        <section style={{ lineHeight: 1.7 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>5. Data Requests & Contact</h2>
          <p>
            To update or delete your inquiry data, contact Magnevents support at{' '}
            <a href="mailto:bookings@magnevents.in" style={{ color: '#7E3044', fontWeight: 600 }}>bookings@magnevents.in</a>{' '}
            or WhatsApp/Phone at <a href="tel:+918076515257" style={{ color: '#7E3044', fontWeight: 600 }}>+91 80765 15257</a>.
          </p>
        </section>
      </article>
    </main>
  );
}
