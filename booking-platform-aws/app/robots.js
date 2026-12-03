import {
  CRAWLER_CATALOG,
  PRIVATE_DISALLOW_PATHS,
  LEGACY_EMPTY_SITEMAP_DISALLOWS,
  ALL_SITEMAP_RELATIVE_URLS,
} from '../lib/seo/crawlerConfig.js';

export default function robots() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '');
  const disallowList = [...PRIVATE_DISALLOW_PATHS, ...LEGACY_EMPTY_SITEMAP_DISALLOWS];

  const byPolicy = (policy) =>
    CRAWLER_CATALOG.filter((c) => c.policy === policy).map((c) => c.userAgent);

  const traditionalAndSearchBots = [
    ...byPolicy('allow_public'),
    'facebookexternalhit',
    'Twitterbot',
    'LinkedInBot',
    'WhatsApp',
  ];

  const curatedAiTrainingBots = [
    ...byPolicy('allow_curated_ai'),
    ...byPolicy('allow_selective_public'),
    'anthropic-ai',
    'FacebookBot',
  ];

  const disallowedScrapers = byPolicy('disallow_all');

  return {
    rules: [
      {
        userAgent: disallowedScrapers,
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: disallowList,
      },
      {
        userAgent: traditionalAndSearchBots,
        allow: '/',
        disallow: disallowList,
      },
      {
        userAgent: curatedAiTrainingBots,
        allow: [
          '/',
          '/artists',
          '/artists/',
          '/states/',
          '/weddings',
          '/pricing',
          '/ai-search',
          '/services',
          '/how-to-book',
          '/why-choose',
          '/blog-post',
          '/llms.txt',
          '/llms-full.txt',
        ],
        disallow: [
          ...disallowList,
          '/*-in-*',
          '/sitemaps/',
        ],
      },
    ],
    sitemap: ALL_SITEMAP_RELATIVE_URLS.map((p) => `${baseUrl}${p}`),
    host: baseUrl,
  };
}
