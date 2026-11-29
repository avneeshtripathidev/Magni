/**
 * INDEXNOW & SEARCH ENGINE INSTANT SUBMISSION PIPELINE
 * File: src/worker/indexingNotifier.ts
 * 
 * Automatically pings IndexNow API (Bing, Yandex, Seznam, Naver) and Google Sitemap Ping
 * for newly generated or updated sitemaps and URLs.
 */

export const INDEXNOW_API_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const CANONICAL_HOST = 'www.magnevents.in';

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation?: string;
  urlList: string[];
}

export interface SubmissionResult {
  success: boolean;
  status: number;
  submittedCount: number;
  message: string;
}

/**
 * Submits up to 10,000 URLs in a single batch to IndexNow API.
 */
export async function submitToIndexNow(
  urls: string[],
  apiKey: string = 'magnevents-indexnow-key-2026',
  keyLocation: string = `https://${CANONICAL_HOST}/magnevents-indexnow-key-2026.txt`
): Promise<SubmissionResult> {
  if (!urls || urls.length === 0) {
    return { success: false, status: 400, submittedCount: 0, message: 'URL list is empty.' };
  }

  // Deduplicate and filter canonical URLs
  const cleanUrls = Array.from(new Set(urls))
    .filter(u => u.startsWith(`https://${CANONICAL_HOST}`))
    .slice(0, 10000); // IndexNow max limit per request is 10,000

  const payload: IndexNowPayload = {
    host: CANONICAL_HOST,
    key: apiKey,
    keyLocation,
    urlList: cleanUrls
  };

  try {
    const response = await fetch(INDEXNOW_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    if (response.ok || response.status === 200 || response.status === 202) {
      return {
        success: true,
        status: response.status,
        submittedCount: cleanUrls.length,
        message: `Successfully notified IndexNow of ${cleanUrls.length} URLs.`
      };
    } else {
      const errText = await response.text();
      return {
        success: false,
        status: response.status,
        submittedCount: 0,
        message: `IndexNow responded with status ${response.status}: ${errText}`
      };
    }
  } catch (error: any) {
    return {
      success: false,
      status: 500,
      submittedCount: 0,
      message: `Failed to connect to IndexNow: ${error.message}`
    };
  }
}

/**
 * Pings Google to re-crawl the master sitemap index.
 */
export async function pingGoogleSitemap(
  sitemapIndexUrl: string = `https://${CANONICAL_HOST}/sitemap-index.xml`
): Promise<boolean> {
  const pingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapIndexUrl)}`;
  try {
    const res = await fetch(pingUrl, { method: 'GET' });
    return res.ok || res.status === 200;
  } catch (err) {
    console.warn('[IndexingNotifier] Google ping failed:', err);
    return false;
  }
}
