// Shared in-memory + sessionStorage client cache for global site settings
// Eliminates redundant /api/settings/* serverless invocations across components & page navigations

const memoryCache = new Map();
const inFlightRequests = new Map();
const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes

async function fetchWithDedupe(endpoint, storageKey) {
  const now = Date.now();

  // 1. Check in-memory cache
  const mem = memoryCache.get(endpoint);
  if (mem && (now - mem.ts < SESSION_TTL_MS)) {
    return mem.data;
  }

  // 2. Check sessionStorage cache across full-page reloads
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ts && (now - parsed.ts < SESSION_TTL_MS) && parsed.data) {
          memoryCache.set(endpoint, parsed);
          return parsed.data;
        }
      }
    } catch (e) {}
  }

  // 3. Share single in-flight promise if multiple components mount concurrently
  if (inFlightRequests.has(endpoint)) {
    return inFlightRequests.get(endpoint);
  }

  const reqPromise = fetch(endpoint)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      if (data) {
        const entry = { data, ts: Date.now() };
        memoryCache.set(endpoint, entry);
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(storageKey, JSON.stringify(entry));
          } catch (e) {}
        }
      }
      inFlightRequests.delete(endpoint);
      return data;
    })
    .catch((err) => {
      inFlightRequests.delete(endpoint);
      throw err;
    });

  inFlightRequests.set(endpoint, reqPromise);
  return reqPromise;
}

export function getDiwaliOfferSettings() {
  return fetchWithDedupe('/api/settings/diwali-offer', 'magnevents_cache_diwali_offer_v1');
}

export function getTopAdSettings() {
  return fetchWithDedupe('/api/settings/top-ad', 'magnevents_cache_top_ad_v1');
}
