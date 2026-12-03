export default function robots() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');
  
  // Only disallow private backend and internal admin routes.
  // DO NOT disallow public URLs (/artists, /ai-search, /thank-you, etc.) or JS/CSS assets (/_next/*) in robots.txt.
  // Disallowing a linked URL in robots.txt prevents Googlebot from reading its "noindex" or "canonical" tag,
  // directly causing GSC errors: "Indexed, though blocked by robots.txt" and "Blocked by robots.txt validation failed".
  const disallowList = [
    '/api/',
    '/admin/',
    '/dashboard/',
    '/private/',
    '/preview/',
    '/sitemaps/all-1063-cities-sitemap.xml',
    '/sitemaps/sitemap-weddings-tier2.xml',
    '/sitemaps/sitemap-private-parties-tier2.xml',
    '/sitemaps/artists-categories-sitemap.xml',
    '/sitemaps/events-sitemap.xml',
  ];

  return {
    rules: [
      {
        userAgent: [
          'AhrefsBot',
          'SemrushBot',
          'SemrushBot-SA',
          'MJ12bot',
          'DotBot',
          'PetalBot',
          'Bytespider',
          'Amazonbot',
          'DataForSeoBot',
          'CCBot',
          'Baiduspider',
          'YandexBot',
          'BLEXBot'
        ],
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: disallowList,
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-Web',
          'anthropic-ai',
          'OAI-SearchBot',
          'meta-externalagent',
          'FacebookBot',
        ],
        allow: [
          '/',
          '/artists',
          '/weddings',
          '/pricing',
          '/ai-search',
          '/services',
          '/how-to-book',
          '/why-choose',
          '/llms.txt',
          '/llms-full.txt',
        ],
        disallow: [
          ...disallowList,
          '/*-in-*',
          '/city/',
          '/events/',
          '/artists/*/',
          '/sitemaps/',
        ],
      },
      {
        userAgent: [
          'Googlebot',
          'Googlebot-Image',
          'Googlebot-Mobile',
          'AdsBot-Google',
          'Bingbot',
          'Slurp',
          'DuckDuckBot',
          'Applebot',
          'facebookexternalhit',
          'Twitterbot',
          'LinkedInBot',
          'WhatsApp',
        ],
        allow: '/',
        disallow: disallowList,
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemaps/sitemap-index.xml`,
      `${baseUrl}/sitemaps/sitemap-core.xml`,
      `${baseUrl}/sitemaps/sitemap-artists.xml`,
      `${baseUrl}/sitemaps/sitemap-seasonal-festivals.xml`,
      `${baseUrl}/sitemaps/sitemap-weddings-tier1.xml`,
      `${baseUrl}/sitemaps/sitemap-private-parties-tier1.xml`,
      `${baseUrl}/sitemaps/sitemap-cities-general.xml`,
      `${baseUrl}/llms.txt`,
      `${baseUrl}/llms-full.txt`,
    ],
    host: baseUrl,
  };
}
