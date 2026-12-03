'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { captureAndPersistGoogleAdsAttribution, readAdContextCookie } from '@/app/utils/googleAdsAttribution';

const TRACKING_QUERY_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'fbclid', 'wbraid', 'gbraid', 'msclkid', 'ttclid', 'twclid',
  'gad_source', 'gad_campaignid', '_kw_routed'
];

export default function Tracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hostname = window.location.hostname || '';

    // Skip analytics tracking if running in localhost, local dev, or on vercel.app preview URLs
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.vercel.app')
    ) {
      return;
    }

    // Skip automated headless crawlers, bots, synthetic monitors, and empty UAs
    const ua = window.navigator?.userAgent || '';
    if (
      !ua ||
      ua.length < 20 ||
      window.navigator?.webdriver ||
      /bot|crawler|spider|slurp|headless|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl|wget|python|ahrefs|semrush|mj12|bytespider|petalbot|gptbot|claudebot|bingbot|googlebot|yandex|applebot|facebookexternalhit|twitterbot|whatsapp|preview|prerender/i.test(ua)
    ) {
      return;
    }

    const attribution = captureAndPersistGoogleAdsAttribution();

    // Strip bulky Google Ads / UTM tracking IDs from the browser address bar once attribution is persisted,
    // leaving only the clean main link (e.g. https://www.magnevents.in/singer-in-gurgaon)
    try {
      const currentUrl = new URL(window.location.href);
      let hasTrackingParams = false;
      for (const k of TRACKING_QUERY_PARAMS) {
        if (currentUrl.searchParams.has(k)) {
          hasTrackingParams = true;
          currentUrl.searchParams.delete(k);
        }
      }
      if (hasTrackingParams) {
        const cleanSearch = currentUrl.searchParams.toString();
        const cleanAddress = currentUrl.pathname + (cleanSearch ? `?${cleanSearch}` : '') + currentUrl.hash;
        window.setTimeout(() => {
          try {
            window.history.replaceState(null, '', cleanAddress);
          } catch (err) {}
        }, 400);
      }
    } catch (e) {}

    const currentFullPath = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');

    // Deduplicate identical path views within 5 minutes (300s) to minimize Node Serverless CPU invocations
    try {
      const lastPingRaw = sessionStorage.getItem('magnevents_last_analytics_ping');
      if (lastPingRaw) {
        const lastPing = JSON.parse(lastPingRaw);
        if (lastPing.path === currentFullPath && (Date.now() - lastPing.ts < 300000)) {
          return;
        }
      }
    } catch (e) {}

    // 1. Maintain persistent session ID across tabs/pages
    let sessionId = sessionStorage.getItem('analytics_session_id');
    if (!sessionId) {
      sessionId = 'sess_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
      sessionStorage.setItem('analytics_session_id', sessionId);
    }

    // 2. Extract UTM & Ad parameters from current URL + persisted attribution / Edge cookie
    const currentParams = {};
    const cookieCtx = readAdContextCookie();
    const keysToCheck = [
      // UTM
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
      // Ad Click IDs
      'gclid', 'fbclid', 'wbraid', 'gbraid', 'msclkid', 'ttclid', 'twclid',
      // Custom campaign & ad IDs
      'campaign_id', 'campaign', 'ad_id', 'adid', 'adset_id', 'src'
    ];

    keysToCheck.forEach((key) => {
      const val = searchParams?.get(key) || cookieCtx[key] || attribution?.[key];
      if (val) currentParams[key] = val;
    });

    // Check if current URL brought ad/campaign params
    const hasNewAdParams = Object.keys(currentParams).length > 0;
    let storedCampaign = null;

    try {
      if (hasNewAdParams) {
        // Store in sessionStorage so all subsequent page views in this session preserve the ad attribution
        sessionStorage.setItem('magnevents_ad_campaign', JSON.stringify(currentParams));
        storedCampaign = currentParams;
      } else {
        // If not in URL, read from session (user navigating to 2nd or 3rd page after clicking ad)
        const cached = sessionStorage.getItem('magnevents_ad_campaign');
        if (cached) storedCampaign = JSON.parse(cached);
      }
    } catch (e) {}

    const campaignParams = storedCampaign || currentParams;

    // 3. Extract client-side environment & screen metrics
    const screenWidth = window.screen?.width || 0;
    const screenHeight = window.screen?.height || 0;
    const viewportWidth = window.innerWidth || 0;
    const viewportHeight = window.innerHeight || 0;

    // 4. Check cached location if already detected
    let cachedLocation = null;
    try {
      const stored = sessionStorage.getItem('magnevents_user_location');
      if (stored) cachedLocation = JSON.parse(stored);
    } catch (e) {}

    const payload = {
      path: pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : ''),
      type: 'page_view',
      userAgent: window.navigator?.userAgent || '',
      sessionId,
      clientDetails: {
        screen: screenWidth && screenHeight ? `${screenWidth}x${screenHeight}` : '',
        viewport: viewportWidth && viewportHeight ? `${viewportWidth}x${viewportHeight}` : '',
        pixelRatio: window.devicePixelRatio || 1,
        language: window.navigator?.language || '',
        languages: window.navigator?.languages || [],
        platform: window.navigator?.platform || '',
        referrer: document.referrer || '',
        fullUrl: window.location?.href || '',
        timezone: Intl?.DateTimeFormat?.().resolvedOptions?.().timeZone || '',
        network: navigator?.connection?.effectiveType || '',
        // Ad & Campaign Intelligence
        campaignParams
      },
      clientLocation: cachedLocation
    };

    const timerId = setTimeout(() => {
      try {
        sessionStorage.setItem('magnevents_last_analytics_ping', JSON.stringify({ path: currentFullPath, ts: Date.now() }));
      } catch (e) {}

      fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch((err) => {
        console.warn('Analytics ping skipped:', err?.message || err);
      });
    }, 1200);

    return () => clearTimeout(timerId);

  }, [pathname, searchParams]);

  return null;
}
