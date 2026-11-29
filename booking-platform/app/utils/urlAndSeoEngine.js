/**
 * URL AND TECHNICAL SEO ENGINE FOR MAGNEVENTS (JS Version for Next.js)
 * (https://www.magnevents.in)
 */

import { MASTER_OCCASIONS, getOccasionBySlug } from '../constants/masterOccasionTaxonomy.js';

export const CANONICAL_BASE_URL = 'https://www.magnevents.in';

export const DISALLOWED_TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'fbclid', 'msclkid', 'twclid', 'dclid', 'gbraid', 'wbraid',
  'ref', 'source', 'campaign', 'affiliate', '_ga', '_gl', 'mc_cid', 'mc_eid',
  'trk', 'tracking_id', 'yclid', 'bypass'
]);

export function normalizePrefixVariant(path) {
  let clean = path || '';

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

  const prefixReplacements = [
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

export function generateCanonicalUrl(rawPath, rawParams) {
  if (!rawPath) return CANONICAL_BASE_URL;

  let path = decodeURIComponent(rawPath).trim().toLowerCase();

  const queryIndex = path.indexOf('?');
  let inlineParams = null;
  if (queryIndex !== -1) {
    inlineParams = new URLSearchParams(path.slice(queryIndex));
    path = path.slice(0, queryIndex);
  }

  if (!path.startsWith('/')) path = '/' + path;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  path = normalizePrefixVariant(path);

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

export function getSeasonalBoost(occasionSlug, targetDate = new Date()) {
  const occasion = getOccasionBySlug(occasionSlug);
  if (!occasion) {
    return { priority: 0.85, changefreq: 'weekly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
  }

  if (occasion.cluster !== 'festival' && occasion.cluster !== 'year-end') {
    return { priority: 0.88, changefreq: 'weekly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
  }

  const currentMonth = targetDate.getMonth() + 1;
  const currentDay = targetDate.getDate();

  if (occasion.peakWindow) {
    const { startMonth, startDay, endMonth, endDay } = occasion.peakWindow;
    const currentYear = targetDate.getFullYear();

    let eventStartDate = new Date(currentYear, startMonth - 1, startDay);
    let eventEndDate = new Date(currentYear, endMonth - 1, endDay);

    if (endMonth < startMonth) {
      if (currentMonth <= endMonth) {
        eventStartDate = new Date(currentYear - 1, startMonth - 1, startDay);
      } else {
        eventEndDate = new Date(currentYear + 1, endMonth - 1, endDay);
      }
    }

    if (targetDate >= eventStartDate && targetDate <= eventEndDate) {
      return { priority: 1.00, changefreq: 'daily', isPeak: true, isUpcoming: false, daysUntilPeak: 0 };
    }

    let diffDays = Math.ceil((eventStartDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      const nextYearStart = new Date(currentYear + 1, startMonth - 1, startDay);
      diffDays = Math.ceil((nextYearStart.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    }

    if (diffDays <= 60 && diffDays > 0) {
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

  if (occasion.activeMonths.includes(currentMonth)) {
    return { priority: 0.90, changefreq: 'daily', isPeak: true, isUpcoming: false, daysUntilPeak: 0 };
  }

  return { priority: 0.75, changefreq: 'monthly', isPeak: false, isUpcoming: false, daysUntilPeak: null };
}

export function buildBreadcrumbSchema(items) {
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
}) {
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

export function buildFAQSchema(faqs) {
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
