import Link from 'next/link';
import CityHeroBookingForm from '@/app/components/city/CityHeroBookingForm';
import '@/app/seo-pages.css';

export default function ArtistSeoDirectoryView({
  breadcrumbs = [],
  badge = 'Verified Direct Artist Booking',
  h1,
  leadDescription,
  cityName = 'India',
  highlights = [],
  categories = [],
  genres = [],
  artists = [],
  artistsHeading = 'Verified Performers Available',
  priceNote = '',
  logisticsNotes = [],
  faqs = [],
  relatedLinks = [],
  schemas = [],
  emptyInventoryNotice = '',
}) {
  return (
    <main className="city-landing-page">
      {schemas.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas) }}
        />
      )}

      <section className="city-hero">
        <div className="city-hero-inner">
          <div className="city-hero-left">
            <nav aria-label="Breadcrumb" style={{ fontSize: '0.85rem', marginBottom: '12px', color: '#6b5e59' }}>
              {breadcrumbs.map((bc, idx) => (
                <span key={bc.href || bc.name}>
                  {idx > 0 && ' / '}
                  {idx < breadcrumbs.length - 1 ? (
                    <Link href={bc.href} style={{ color: '#7E3044', textDecoration: 'none', fontWeight: 500 }}>
                      {bc.name}
                    </Link>
                  ) : (
                    <span style={{ color: '#29272A', fontWeight: 600 }}>{bc.name}</span>
                  )}
                </span>
              ))}
            </nav>

            <span
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '999px',
                background: 'rgba(126, 48, 68, 0.1)',
                color: '#7E3044',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '12px',
              }}
            >
              {badge}
            </span>

            <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.75rem)', lineHeight: 1.15, fontWeight: 800, color: '#29272A', marginBottom: '14px' }}>
              {h1}
            </h1>

            <p style={{ fontSize: '1.05rem', lineHeight: 1.65, color: '#453e3b', maxWidth: '68ch', marginBottom: '18px' }}>
              {leadDescription}
            </p>

            {highlights.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
                {highlights.map((h) => (
                  <span
                    key={h}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      background: '#fff',
                      border: '1px solid #D8C4B7',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: '#29272A',
                    }}
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}

            {priceNote && (
              <p style={{ fontSize: '0.92rem', color: '#5b4e49', background: 'rgba(232,185,67,0.12)', border: '1px solid rgba(232,185,67,0.4)', borderRadius: '10px', padding: '10px 14px', maxWidth: '64ch' }}>
                <strong>Direct Pricing Transparency:</strong> {priceNote}
              </p>
            )}
          </div>

          <div className="city-hero-right">
            <CityHeroBookingForm cityName={cityName} />
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '32px 18px 8px' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#29272A', marginBottom: '14px' }}>
            Available Artist Categories in {cityName}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '12px' }}>
            {categories.map((cat) => (
              <Link
                key={cat.href}
                href={cat.href}
                style={{
                  display: 'block',
                  background: '#fff',
                  border: '1px solid #D8C4B7',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  textDecoration: 'none',
                  color: '#29272A',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#7E3044', marginBottom: '4px' }}>
                  {cat.name}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#5b4e49' }}>
                  {cat.count > 0 ? `${cat.count} verified ${cat.count === 1 ? 'performer' : 'performers'}` : 'Regional availability'}
                  {cat.priceRange ? ` • ${cat.priceRange}` : ''}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {genres.length > 0 && (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 18px 8px' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#29272A', marginBottom: '10px' }}>
            Popular Genres & Performance Styles
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {genres.slice(0, 18).map((g) => (
              <span
                key={g}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: '#fff',
                  border: '1px solid #D8C4B7',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                {g}
              </span>
            ))}
          </div>
        </section>
      )}

      <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '32px 18px' }}>
        <h2 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#29272A', marginBottom: '16px' }}>
          {artistsHeading}
        </h2>

        {emptyInventoryNotice && (
          <p style={{ marginBottom: '16px', padding: '12px 16px', background: '#fff', border: '1px solid #D8C4B7', borderRadius: '10px', color: '#453e3b' }}>
            {emptyInventoryNotice}
          </p>
        )}

        {artists.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '18px' }}>
            {artists.map((artist) => (
              <article
                key={artist.slug || artist.id}
                style={{
                  background: '#fff',
                  border: '1px solid #D8C4B7',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Link href={`/artist/${artist.slug}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block', padding: '16px' }}>
                  {artist.img && (
                    <div style={{ width: '100%', height: '180px', borderRadius: '10px', overflow: 'hidden', marginBottom: '12px', background: '#1e1c1e' }}>
                      <img
                        src={artist.img}
                        alt={`${artist.public_alias || artist.name} - ${artist.category} in ${artist.city}`}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                  <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#29272A', marginBottom: '4px' }}>
                    {artist.public_alias || artist.name}
                  </h3>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#7E3044', marginBottom: '6px' }}>
                    {artist.category}{artist.subCategory ? ` • ${artist.subCategory}` : ''}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#5b4e49', marginBottom: '8px' }}>
                    Based in {artist.city}{artist.state ? `, ${artist.state}` : ''}
                  </div>
                  {artist.price_min && (
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#29272A' }}>
                      Starts at ₹{Number(artist.price_min).toLocaleString('en-IN')}
                    </div>
                  )}
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ background: '#fff', border: '1px solid #D8C4B7', borderRadius: '12px', padding: '20px', color: '#453e3b' }}>
            No verified artists currently listed in this exact filter. Browse all{' '}
            <Link href="/artists" style={{ color: '#E45F60', fontWeight: 700 }}>
              verified artists across India
            </Link>{' '}
            or submit an inquiry above for regional availability.
          </div>
        )}
      </section>

      {logisticsNotes.length > 0 && (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '12px 18px 28px' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#29272A', marginBottom: '12px' }}>
            Local Booking Logistics & Venue Notes — {cityName}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            {logisticsNotes.map((note) => (
              <div key={note.title} style={{ background: '#fff', border: '1px solid #D8C4B7', borderRadius: '12px', padding: '16px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#7E3044', marginBottom: '6px' }}>{note.title}</h3>
                <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: '#453e3b', margin: 0 }}>{note.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '16px 18px 36px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#29272A', marginBottom: '14px' }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: 'grid', gap: '10px' }}>
            {faqs.map((faq) => (
              <details
                key={faq.q}
                open
                style={{ background: '#fff', border: '1px solid #D8C4B7', borderRadius: '10px', padding: '14px 16px' }}
              >
                <summary style={{ fontWeight: 700, fontSize: '0.98rem', color: '#29272A', cursor: 'pointer' }}>
                  {faq.q}
                </summary>
                <p style={{ marginTop: '8px', marginBottom: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#453e3b' }}>
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {relatedLinks.length > 0 && (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '12px 18px 48px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#29272A', marginBottom: '12px' }}>
            Explore Nearby Locations & Artist Categories
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {relatedLinks.map((lnk) => (
              <Link
                key={lnk.href}
                href={lnk.href}
                style={{
                  padding: '8px 14px',
                  background: '#fff',
                  border: '1px solid #D8C4B7',
                  borderRadius: '9px',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: '#7E3044',
                  textDecoration: 'none',
                }}
              >
                {lnk.label}
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
