/**
 * Maintainable Crawler Policy & AI Discovery Configuration for Magnevents AWS Booking Platform.
 * Distinguishes traditional search indexers, AI search/user-triggered fetchers,
 * AI model-training crawlers, and aggressive third-party scrapers.
 */

export const PRIVATE_DISALLOW_PATHS = [
  '/api/',
  '/api/private/',
  '/api/internal/',
  '/internal/',
  '/admin/',
  '/dashboard/',
  '/account/',
  '/login/',
  '/private/',
  '/preview/',
];

export const LEGACY_EMPTY_SITEMAP_PATHS = [
  '/sitemaps/all-1063-cities-sitemap.xml',
  '/sitemaps/sitemap-weddings-tier2.xml',
  '/sitemaps/sitemap-private-parties-tier2.xml',
  '/sitemaps/artists-categories-sitemap.xml',
  '/sitemaps/events-sitemap.xml',
];

// Kept empty so Googlebot can recrawl legacy empty XMLs, read X-Robots-Tag: noindex, and purge them cleanly
export const LEGACY_EMPTY_SITEMAP_DISALLOWS = [];

export const CRAWLER_CATALOG = [
  // Traditional Search Engines (full public indexing allowed; private paths blocked)
  { userAgent: 'Googlebot', category: 'traditional_search', purpose: 'Google Web Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Googlebot-Image', category: 'traditional_search', purpose: 'Google Image Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Googlebot-News', category: 'traditional_search', purpose: 'Google News & editorial content', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Bingbot', category: 'traditional_search', purpose: 'Microsoft Bing Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'DuckDuckBot', category: 'traditional_search', purpose: 'DuckDuckGo Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Applebot', category: 'traditional_search', purpose: 'Apple Spotlight & Siri Search', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Slurp', category: 'traditional_search', purpose: 'Yahoo Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'YandexBot', category: 'traditional_search', purpose: 'Yandex Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Baiduspider', category: 'traditional_search', purpose: 'Baidu Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'AdsBot-Google', category: 'search_ads', purpose: 'Google Ads landing page quality verification', policy: 'allow_public', allowPublic: true },

  // AI Search & User-Triggered Retrieval Crawlers (public discovery allowed cleanly)
  { userAgent: 'OAI-SearchBot', category: 'ai_search', purpose: 'OpenAI ChatGPT Search link discovery & citations', policy: 'allow_public', allowPublic: true },
  { userAgent: 'ChatGPT-User', category: 'ai_user_fetcher', purpose: 'Real-time ChatGPT user-triggered page retrieval', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Claude-SearchBot', category: 'ai_search', purpose: 'Anthropic Claude Web Search indexing', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Claude-User', category: 'ai_user_fetcher', purpose: 'Real-time Claude user-triggered page retrieval', policy: 'allow_public', allowPublic: true },
  { userAgent: 'PerplexityBot', category: 'ai_search', purpose: 'Perplexity AI Search discovery & citations', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Perplexity-User', category: 'ai_user_fetcher', purpose: 'Real-time Perplexity user-triggered retrieval', policy: 'allow_public', allowPublic: true },
  { userAgent: 'GoogleOther', category: 'ai_research', purpose: 'Google non-core research & generic fetch', policy: 'allow_selective_public', allowPublic: true },
  { userAgent: 'Meta-ExternalFetcher', category: 'ai_user_fetcher', purpose: 'Meta AI user-initiated retrieval fetcher', policy: 'allow_public', allowPublic: true },
  { userAgent: 'Amazonbot', category: 'ai_search', purpose: 'Amazon Alexa / product & Q&A web discovery', policy: 'allow_public', allowPublic: true },

  // AI Foundation Model Training Crawlers (curated core info & llms.txt allowed; bulk programmatic scraping limited)
  { userAgent: 'GPTBot', category: 'ai_training', purpose: 'OpenAI model training corpus', policy: 'allow_curated_ai', allowPublic: true },
  { userAgent: 'ClaudeBot', category: 'ai_training', purpose: 'Anthropic model training corpus', policy: 'allow_curated_ai', allowPublic: true },
  { userAgent: 'Google-Extended', category: 'ai_training', purpose: 'Google Gemini/Vertex grounding & training control', policy: 'allow_curated_ai', allowPublic: true },
  { userAgent: 'Meta-ExternalAgent', category: 'ai_training', purpose: 'Meta AI model training corpus', policy: 'allow_curated_ai', allowPublic: true },
  { userAgent: 'Bytespider', category: 'ai_training_bulk', purpose: 'ByteDance bulk training scraper (disallowed due to aggressive crawling)', policy: 'disallow_all', allowPublic: false },

  // Aggressive SEO / Bulk Scrapers
  { userAgent: 'AhrefsBot', category: 'seo_scraper', purpose: 'Third-party backlink scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'SemrushBot', category: 'seo_scraper', purpose: 'Third-party SEO scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'SemrushBot-SA', category: 'seo_scraper', purpose: 'Third-party SEO scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'MJ12bot', category: 'seo_scraper', purpose: 'Majestic bulk crawler', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'DotBot', category: 'seo_scraper', purpose: 'Moz OpenSiteExplorer scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'PetalBot', category: 'seo_scraper', purpose: 'Petal bulk scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'DataForSeoBot', category: 'seo_scraper', purpose: 'Automated SERP scraper', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'CCBot', category: 'bulk_training', purpose: 'CommonCrawl bulk archival dump', policy: 'disallow_all', allowPublic: false },
  { userAgent: 'BLEXBot', category: 'seo_scraper', purpose: 'Third-party link scraper', policy: 'disallow_all', allowPublic: false },
];

export const ALL_SITEMAP_RELATIVE_URLS = [
  // Canonical Master Index
  '/sitemap.xml',
  '/sitemaps/sitemap-index.xml',
  // Preserved Existing Shards (Never remove)
  '/sitemaps/sitemap-core.xml',
  '/sitemaps/sitemap-artists.xml',
  '/sitemaps/sitemap-seasonal-festivals.xml',
  '/sitemaps/sitemap-weddings-tier1.xml',
  '/sitemaps/sitemap-private-parties-tier1.xml',
  '/sitemaps/sitemap-cities-general.xml',
  // New Additive Granular Sitemap Shards
  '/sitemaps/static.xml',
  '/sitemaps/cities.xml',
  '/sitemaps/states.xml',
  '/sitemaps/categories.xml',
  '/sitemaps/artists.xml',
  '/sitemaps/services.xml',
  '/sitemaps/blog.xml',
  '/sitemaps/location-categories.xml',
  // AI Discovery Endpoints
  '/llms.txt',
  '/llms-full.txt',
];
