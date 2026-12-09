/**
 * Unified Data-Access Layer: DynamoDB Primary + Supabase Fallback
 *
 * @template T
 * @param {Object} options
 * @param {() => Promise<T[]>} options.primaryFn - DynamoDB query function
 * @param {() => Promise<T[]>} options.fallbackFn - Supabase query function
 * @param {number} [options.timeoutMs=2500] - Timeout in ms for primaryFn
 * @param {string} options.context - Descriptive context name for structured logs
 * @returns {Promise<{ data: T[], source: 'dynamodb' | 'supabase' }>}
 */
export async function fetchWithFallback({
  primaryFn,
  fallbackFn,
  timeoutMs = 2500,
  context,
}) {
  let fallbackReason = null;

  try {
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error(`DynamoDB timeout after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    const primaryData = await Promise.race([
      Promise.resolve().then(() => primaryFn()),
      timeoutPromise,
    ]).finally(() => {
      if (timerId) clearTimeout(timerId);
    });

    if (Array.isArray(primaryData) && primaryData.length > 0) {
      return { data: primaryData, source: 'dynamodb' };
    }

    fallbackReason =
      primaryData === null || primaryData === undefined
        ? `primaryFn returned ${String(primaryData)}`
        : 'primaryFn returned empty array (0 records)';
  } catch (err) {
    fallbackReason = err?.name
      ? `${err.name}: ${err.message || 'Unknown error'}`
      : err?.message || String(err);
  }

  console.warn(
    `[fallbackFetcher] Falling back to Supabase | context=${context} | reason=${fallbackReason}`
  );

  const fallbackData = await fallbackFn();
  const normalized = Array.isArray(fallbackData) ? fallbackData : [];

  return { data: normalized, source: 'supabase' };
}
