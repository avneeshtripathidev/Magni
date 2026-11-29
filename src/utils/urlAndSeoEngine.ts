/**
 * URL AND TECHNICAL SEO ENGINE FOR MAGNEVENTS
 * (https://www.magnevents.in)
 * 
 * Provides:
 * 1. Strict canonical URL generator (strips tracking, enforces lowercase, www, removes trailing slashes)
 * 2. Dynamic 60-day festival priority booster for sitemap acceleration
 * 3. Structured Data JSON-LD Schema builders (Service, FAQPage, BreadcrumbList, EntertainmentBusiness)
 * 4. Route canonicalization & prefix consolidation rules
 */

import { MASTER_OCCASIONS, getOccasionBySlug, MasterOccasion } from '../data/masterOccasionTaxonomy';

export const CANONICAL_BASE_URL = 'https://www.magnevents.in';

export const DISALLOWED_TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'fbclid', 'msclkid', 'twclid', 'dclid', 'gbraid', 'wbraid',
  'ref', 'source', 'campaign', 'affiliate', '_ga', '_gl', 'mc_cid', 'mc_eid',
  'trk', 'tracking_id', 'yclid', 'bypass'
]);

/**
 * Strips tracking parameters, lowercases path, trims trailing slashes,
 * and normalizes legacy prefix variants.
 */
export function generateCanonicalUrl(rawPath: string, rawParams?: Record<string, string | number | boolean> | URLSearchParams): string {
  if (!rawPath) return CANONICAL_BASE_URL;

  // Clean raw path
  let path = decodeURIComponent(rawPath).trim().toLowerCase();

  // Remove any query string already attached to path
  const queryIndex = path.indexOf('?');
  let inlineParams: URLSearchParams | null = null;
  if (queryIndex !== -1) {
    inlineParams = new URLSearchParams(path.slice(queryIndex));
    path = path.slice(0, queryIndex);
  }

  // Ensure leading slash and remove trailing slash (except root '/')
  if (!path.startsWith('/')) path = '/' + path;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  // Normalize legacy prefix routes
  path = normalizePrefixVariant(path);

  // Handle query parameters if needed
  const searchParams = new URLSearchParams();
  if (inlineParams) {
    inlineParams.forEach((val, key) => {
      if (!DISALLOWED_TRACKING_PARAMS.has(key.toLowerCase())) {
        searchParams.set(key, val);
      }
    });
  }
  if (rawParams) {
    if (rawParams instanceof URLSearchParams) {
      rawParams.forEach((val, key) => {
        if (!DISALLOWED_TRACKING_PARAMS.has(key.toLowerCase())) {
          searchParams.set(key, val);
        }
      });
    } else {
      Object.entries(rawParams).forEach(([k, v]) => {
        if (!DISALLOWED_TRACKING_PARAMS.has(k.toLowerCase()) && v !== undefined && v !== null && v !== '') {
          searchParams.set(k, String(v));
        }
      });
    }
  }

  const queryStr = searchParams.toString();
  return `${CANONICAL_BASE_URL}${path}${queryStr ? '?' + queryStr : ''}`;
}

/**
 * Normalizes prefix aliases to maintain strict 1:1 canonical indexing.
 */
export function normalizePrefixVariant(path: string): string {
  let clean = path;

  // Artist profile canonicalization: replace unencoded spaces with hyphens
  if (clean.startsWith('/artist/')) {
    const rawArtistSlug = clean.slice('/artist/'.length);
    const normalizedArtistSlug = rawArtistSlug
      .toLowerCase()
      .replace(/%20/g, '-')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]+/g, '')
      .replace(/^-+|-+$/g, '');
    return `/artist/${normalizedArtistSlug}`;
  }

  const prefixReplacements: [RegExp, string][] = [
    [/^\/book-singer-in-/, '/singer-in-'],
    [/^\/live-singer-in-/, '/singer-in-'],
    [/^\/hire-singer-in-/, '/singer-in-'],
    [/^\/book-dj-in-/, '/dj-in-'],
    [/^\/live-dj-in-/, '/dj-in-'],
    [/^\/hire-dj-in-/, '/dj-in-'],
    [/^\/book-live-band-in-/, '/live-band-in-'],
    [/^\/live-band-for-wedding-in-/, '/wedding-band-in-'],
  ];

  for (const [pattern, replacement] of prefixReplacements) {
    if (pattern.test(clean)) {
      clean = clean.replace(pattern, replacement);
      break;
    }
  }

  return clean;
}

export interface SeasonalBoostResult {
  priority: number;
  changefreq: 'daily' | 'weekly' | 'monthly';
  isPeak: boolean;
  isUpcoming: boolean;
  daysUntilPeak: number | null;
}

/**
 * Dynamic 60-day festival priority booster for sitemaps.
 * Elevates festival and seasonal pages during their high-intent search windows.
 */
export function getSeasonalBoost(occasionSlug: string, targetDate: Date = new Date()): SeasonalBoostResult {
  const occasion = getOccasionBySlug(occasionSlug);
  if (!occasion) {
    return { priority: 0.85, changefreq: 'weekly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
  }

  // Non-festival / year-round occasions have steady priority
  if (occasion.cluster !== 'festival' && occasion.cluster !== 'year-end') {
    return { priority: 0.88, changefreq: 'weekly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
  }

  const currentMonth = targetDate.getMonth() + 1; // 1-12
  const currentDay = targetDate.getDate();

  if (occasion.peakWindow) {
    const { startMonth, startDay, endMonth, endDay } = occasion.peakWindow;
    const currentYear = targetDate.getFullYear();

    // Construct event date
    let eventStartDate = new Date(currentYear, startMonth - 1, startDay);
    let eventEndDate = new Date(currentYear, endMonth - 1, endDay);

    // If window crosses year boundary (e.g. Dec to Jan)
    if (endMonth < startMonth) {
      if (currentMonth <= endMonth) {
        eventStartDate = new Date(currentYear - 1, startMonth - 1, startDay);
      } else {
        eventEndDate = new Date(currentYear + 1, endMonth - 1, endDay);
      }
    }

    // Active Peak Window
    if (targetDate >= eventStartDate && targetDate <= eventEndDate) {
      return { priority: 1.00, changefreq: 'daily', isPeak: true, isUpcoming: false, daysUntilPeak: 0 };
    }

    // Days until start
    let diffDays = Math.ceil((eventStartDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      // Event already passed this year, check next year
      const nextYearStart = new Date(currentYear + 1, startMonth - 1, startDay);
      diffDays = Math.ceil((nextYearStart.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    }

    // 60-Day Accelerator Window
    if (diffDays <= 60 && diffDays > 0) {
      // Linear ramp from 0.88 to 0.98 as festival approaches
      const boost = 0.88 + ((60 - diffDays) / 60) * 0.10;
      return {
        priority: parseFloat(boost.toFixed(2)),
        changefreq: diffDays <= 14 ? 'daily' : 'weekly',
        isPeak: false,
        isUpcoming: true,
        daysUntilPeak: diffDays
      };
    }
  }

  // Check active months fallback
  if (occasion.activeMonths.includes(currentMonth)) {
    return { priority: 0.90, changefreq: 'daily', isPeak: true, isUpcoming: false, daysUntilPeak: 0 };
  }

  // Off-season
  return { priority: 0.75, changefreq: 'monthly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
}

/**
 * Structured Data Builders for Rich Snippets & Schema.org validation
 */

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((item, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': item.name,
      'item': item.url.startsWith('http') ? item.url : `${CANONICAL_BASE_URL}${item.url}`
    }))
  };
}

export interface ServiceSchemaParams {
  category: string;
  occasion?: string;
  city: string;
  state?: string;
  url: string;
  startingPrice?: number;
  maxPrice?: number;
  ratingValue?: number;
  reviewCount?: number;
}

export function buildServiceSchema({
  category,
  occasion,
  city,
  state = 'India',
  url,
  startingPrice = 5999,
  maxPrice = 150000,
  ratingValue = 4.9,
  reviewCount = 180
}: ServiceSchemaParams) {
  const serviceTitle = occasion 
    ? `Book ${category} for ${occasion} in ${city}`
    : `Book ${category} in ${city}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    'name': serviceTitle,
    'serviceType': category,
    'description': `Direct artist booking marketplace for verified ${category.toLowerCase()} in ${city}, ${state}. 0% middleman fees, instant quotes, and 100% Artist Arrival Guarantee.`,
    'url': url.startsWith('http') ? url : `${CANONICAL_BASE_URL}${url}`,
    'provider': {
      '@type': 'EntertainmentBusiness',
      'name': 'Magnevents',
      'url': CANONICAL_BASE_URL,
      'telephone': '+91 80765 15257',
      'email': 'magneventsdotin@gmail.com',
      'priceRange': `₹${startingPrice.toLocaleString('en-IN')} - ₹${maxPrice.toLocaleString('en-IN')}`
    },
    'areaServed': {
      '@type': 'City',
      'name': city,
      'containedInPlace': {
        '@type': 'AdministrativeArea',
        'name': state
      }
    },
    'offers': {
      '@type': 'AggregateOffer',
      'priceCurrency': 'INR',
      'lowPrice': startingPrice,
      'highPrice': maxPrice,
      'offerCount': '150',
      'availability': 'https://schema.org/InStock'
    },
    'aggregateRating': {
      '@type': 'AggregateRating',
      'ratingValue': ratingValue.toFixed(1),
      'bestRating': '5.0',
      'worstRating': '1.0',
      'ratingCount': reviewCount
    }
  };
}

export interface FAQItem {
  question: string;
  answer: string;
}

export function buildFAQSchema(faqs: FAQItem[]) {
  if (!faqs || faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': faqs.map(faq => ({
      '@type': 'Question',
      'name': faq.question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': faq.answer
      }
    }))
  };
}

export function buildEntertainmentBusinessSchema(city: string, state: string = 'India') {
  return {
    '@context': 'https://schema.org',
    '@type': 'EntertainmentBusiness',
    'name': 'Magnevents',
    'legalName': 'Magnevents India',
    'url': CANONICAL_BASE_URL,
    'logo': `${CANONICAL_BASE_URL}/logo.png`,
    'image': `${CANONICAL_BASE_URL}/og-image.jpg`,
    'telephone': '+91 80765 15257',
    'email': 'magneventsdotin@gmail.com',
    'priceRange': '₹5,999 - ₹2,50,000+',
    'address': {
      '@type': 'PostalAddress',
      'addressLocality': city,
      'addressRegion': state,
      'addressCountry': 'IN'
    },
    'areaServed': [city, state, 'India'],
    'sameAs': [
      'https://www.instagram.com/magnevents.in'
    ]
  };
}
