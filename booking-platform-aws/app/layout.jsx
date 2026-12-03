import '@/app/styles/tokens.css';
import '@/app/styles/flow-unify.css';
import '@/app/index.css';
import '@/app/styles/components/ArtistAvailabilityModal.css';

import { Inter, Playfair_Display } from 'next/font/google';
const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

import dynamic from 'next/dynamic'
import Script from 'next/script'
import { Providers } from '@/app/layouts/Providers';
import { AppShellWrapper } from '@/app/layouts/AppShellWrapper';

const ContactModal = dynamic(() => import('@/app/components/common/ContactModal'), { ssr: false })
const RegisterModal = dynamic(() => import('@/app/components/common/RegisterModal'), { ssr: false })
const GoogleAdsOfferInstantForm = dynamic(() => import('@/app/components/campaign/GoogleAdsOfferInstantForm'), { ssr: false })
const DiwaliOfferBookingForm = dynamic(() => import('@/app/components/campaign/DiwaliOfferBookingForm'), { ssr: false })
const FloatingWhatsApp = dynamic(() => import('@/app/components/common/FloatingWhatsApp'), { ssr: false })
const AIAssistantModal = dynamic(() => import('@/app/components/common/AIAssistantModal'), { ssr: false })
const Tracker = dynamic(() => import('@/app/components/common/Tracker'), { ssr: false })
const InspectGuard = dynamic(() => import('@/app/components/common/InspectGuard'), { ssr: false })
export const viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
};

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in'),
  alternates: {
    canonical: 'https://www.magnevents.in',
  },
  title: 'Book a Singer for House Party, DJs, Live Bands & Private Events | Magnevents',
  description: 'Book verified live singers for house parties, DJs near you, live bands in Pune & Delhi-NCR, house gigs, weddings, and corporate events across India. Transparent direct pricing with 0% agency fees.',
  keywords: [
    'Book Singer Online',
    'Live Singer Booking',
    'Singer for Events',
    'Artist Booking Platform India',
    'Book Artists for Events',
    'Live Music Booking',
    'Book Live Band',
    'Hire Musicians for Events',
    'Event Entertainment Booking',
    'Singer for Wedding',
    'Live Band for Wedding',
    'Bollywood Singer for Wedding',
    'Sufi Singer for Wedding',
    'Wedding Musician Booking',
    'Live Music for Sangeet',
    'Wedding DJ Booking',
    'Singer for Birthday Party',
    'Singer for House Party',
    'Live Music for Private Parties',
    'DJ for Birthday Party',
    'Acoustic Singer for Private Events',
    'Ghazal Singer for Private Party',
    'Singer for Corporate Events',
    'Live Band for Corporate Events',
    'Corporate Event Entertainment',
    'Musicians for Corporate Parties',
    'Professional Event Performers',
    'Bollywood Singer Booking',
    'Punjabi Singer Booking',
    'Sufi Singer Booking',
    'Ghazal Singer Booking',
    'Live Band Booking',
    'DJ Booking',
    'Instrumentalist Booking',
    'Event Anchor Booking',
    'Stand-up Comedian Booking',
    'singers near me',
    'singer for house party',
    'live singer for private party',
    'live singer for house party',
    'house gig',
    'book singer music band',
    'book live singer',
    'dj in kochi',
    'dj booking near me',
    'live band in pune',
    'AI event search',
    'AI artist booking platform',
    'AI musician match',
    'book singer with AI',
    'smart live band booking',
    'live singers in delhi',
    'book singer for house party',
    'guitarist near me',
    'sufi singers in delhi',
    'guitarist for house party',
    'live bands for wedding in delhi',
    'singer in delhi',
    'guitarist at home',
    'live singer for house party near me',
    'live singer near me',
    'live bands in delhi',
    'singer for birthday party',
    'live singer',
    'guitarist for birthday party in delhi',
    'live music at home',
    'live music singers near me',
    'singer for home party',
    'live band for wedding',
    'singer near me',
    'singers for wedding',
    'singer at home',
    'singer for house party in gurgaon',
    'local singers near me'
  ],
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' }
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }
    ]
  },
  appleWebApp: {
    capable: true,
    title: 'Magnevents',
    statusBarStyle: 'default',
  },
  robots: {
    index: true,
    follow: true,
    maxImagePreview: 'large',
    maxSnippet: -1,
    maxVideoPreview: -1,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  authors: [{ name: 'Magnevents Team', url: 'https://www.magnevents.in' }],
  category: 'Entertainment & Live Events',
  openGraph: {
    title: 'Book a Singer for House Party in Delhi-NCR, Weddings & Events | Magnevents',
    description: 'Book a live singer, bands, and artists for house parties in Delhi-NCR, weddings, corporate nights, and private events in India. Verified artists, direct booking, transparent pricing.',
    url: '/',
    siteName: 'Magnevents',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Magnevents - Premium Live Artist Booking'
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Book a Singer for House Party in Delhi-NCR, Weddings & Events | Magnevents',
    description: 'Book a live singer, bands, and artists for house parties in Delhi-NCR, weddings, corporate nights, and private events in India. Verified artists, direct booking, transparent pricing.',
    images: ['/og-image.jpg'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={inter.variable}>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <>
            <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
            <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
          </>
        )}
        {process.env.NEXT_PUBLIC_R2_PUBLIC_URL && (
          <>
            <link rel="preconnect" href={process.env.NEXT_PUBLIC_R2_PUBLIC_URL} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_R2_PUBLIC_URL} />
          </>
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                window.deferredPrompt = e;
                window.dispatchEvent(new CustomEvent('pwa-installable'));
              });
            `
          }}
        />
    
        <Script 
          src="https://www.googletagmanager.com/gtag/js?id=G-VBP8HRFLFG"
          strategy="lazyOnload"
        />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-VBP8HRFLFG');
            gtag('config', 'G-F1VERBXK87');
          `}
        </Script>
        <Script id="google-tag-manager" strategy="lazyOnload">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-KRH84LZ5');
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "Magnevents",
              "url": "https://www.magnevents.in",
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://www.magnevents.in/artists?search={search_term_string}",
                "query-input": "required name=search_term_string"
              }
            })
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "Magnevents",
              "url": process.env.NEXT_PUBLIC_SITE_URL || "https://www.magnevents.in",
              "potentialAction": {
                "@type": "SearchAction",
                "target": `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.magnevents.in"}/ai-search?q={search_term_string}`,
                "query-input": "required name=search_term_string"
              }
            })
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": ["EntertainmentBusiness", "Organization"],
              "name": "Magnevents",
              "image": "https://www.magnevents.in/icon-512.png",
              "logo": "https://www.magnevents.in/icon-512.png",
              "url": "https://www.magnevents.in",
              "telephone": "+91-8076515257",
              "email": "bookings@magnevents.in",
              "priceRange": "₹₹",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": "Delhi NCR",
                "addressRegion": "Delhi",
                "addressCountry": "IN"
              },
              "areaServed": [
                { "@type": "City", "name": "Delhi" },
                { "@type": "City", "name": "New Delhi" },
                { "@type": "City", "name": "Noida" },
                { "@type": "City", "name": "Gurugram" },
                { "@type": "City", "name": "Ghaziabad" },
                { "@type": "City", "name": "Faridabad" },
                { "@type": "City", "name": "Mumbai" },
                { "@type": "City", "name": "Navi Mumbai" },
                { "@type": "City", "name": "Thane" },
                { "@type": "City", "name": "Pune" },
                { "@type": "City", "name": "Bangalore" },
                { "@type": "City", "name": "Hyderabad" },
                { "@type": "City", "name": "Jaipur" },
                { "@type": "City", "name": "Chandigarh" },
                { "@type": "AdministrativeArea", "name": "Delhi NCR" }
              ],
              "openingHoursSpecification": {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                "opens": "09:00",
                "closes": "23:00"
              },
              "contactPoint": [
                {
                  "@type": "ContactPoint",
                  "telephone": "+91-8076515257",
                  "contactType": "customer support",
                  "availableLanguage": ["English", "Hindi"],
                  "contactOption": "HearingImpairedSupported"
                },
                {
                  "@type": "ContactPoint",
                  "telephone": "+91-8076515257",
                  "contactType": "booking concierge",
                  "availableLanguage": ["English", "Hindi"]
                }
              ],
              "sameAs": [
                "https://www.instagram.com/magnevents.in?igsh=MXY2NmtjMm82bTFnaA==",
                "https://x.com/magnevents94",
                "https://youtube.com/@magnevents?si=QsPkahKK-fjSUTe4"
              ],
              "hasOfferCatalog": {
                "@type": "OfferCatalog",
                "name": "Live Entertainment Booking Services",
                "itemListElement": [
                  {
                    "@type": "OfferCatalog",
                    "name": "Live Singers & Vocalists",
                    "itemListElement": [
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Book Singer Online" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Live Singer Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Bollywood Singer Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Sufi Singer Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Punjabi Singer Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Ghazal Singer Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Singer for Wedding" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Singer for Birthday Party" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Singer for Corporate Events" } }
                    ]
                  },
                  {
                    "@type": "OfferCatalog",
                    "name": "Live Bands & Orchestras",
                    "itemListElement": [
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Book Live Band" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Live Band for Wedding" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Live Band for Corporate Events" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Live Music for Sangeet" } }
                    ]
                  },
                  {
                    "@type": "OfferCatalog",
                    "name": "DJs & Stage Artists",
                    "itemListElement": [
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "DJ Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Wedding DJ Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Instrumentalist Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Event Anchor Booking" } },
                      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Stand-up Comedian Booking" } }
                    ]
                  }
                ]
              }
            })
          }}
        />
      </head>
      <body className={`${inter.variable} ${playfair.variable} antialiased`} suppressHydrationWarning>
        <noscript>
          <iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KRH84LZ5" height="0" width="0" style={{ display: 'none', visibility: 'hidden' }}></iframe>
        </noscript>
        <Providers>
          <AppShellWrapper>
            {children}
          </AppShellWrapper>
          <ContactModal />
          <RegisterModal />
          <GoogleAdsOfferInstantForm />
          <DiwaliOfferBookingForm />
          <FloatingWhatsApp />
          <AIAssistantModal />
          <Tracker />
          <InspectGuard />
        </Providers>
      </body>
    </html>
  );
}
