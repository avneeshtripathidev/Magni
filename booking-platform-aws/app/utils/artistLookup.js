import { supabasePublic } from '@/app/utils/supabasePublic';
import { runSafeArtistQuery } from '@/app/utils/publicArtistQuery';
import { getCanonicalArtistSlug } from '@/app/utils/nameFormatter';

/**
 * Server-only fallback resolver for pre-anonymization artist URLs (`/artist/abishua-hanok`,
 * `/artist/karan-rawat-live-07472`) so indexed backlinks permanently redirect cleanly to `/artist/<slug>`
 * without ever exposing or selecting `name` / `stage_name` in public payloads.
 */
async function resolveLegacyArtistByNameServer(client, spaceSearch) {
  if (typeof window !== 'undefined') return null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey || !spaceSearch) return null;

  const stopWords = new Set(['live', 'official', 'singer', 'artist', 'band', 'music', 'the']);
  const tokens = spaceSearch
    .toLowerCase()
    .replace(/([a-z]{3,})live$/g, '$1 live')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w))
    .sort((a, b) => b.length - a.length);

  for (const tok of tokens) {
    try {
      const orExpr = `(name.ilike.*${tok}*,stage_name.ilike.*${tok}*)`;
      const res = await fetch(
        `${supabaseUrl}/rest/v1/artists?select=id&is_live=eq.true&or=${encodeURIComponent(orExpr)}&limit=5`,
        {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
          signal: AbortSignal.timeout(3000),
        }
      );
      if (!res.ok) continue;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length === 1 && rows[0]?.id) {
        const { data: safeRow } = await runSafeArtistQuery(client, (cols) =>
          client.from('artists').select(cols).eq('id', rows[0].id).limit(1).maybeSingle()
        );
        if (safeRow) return safeRow;
      }
    } catch {
      // ignore timeout/network errors
    }
  }
  return null;
}

/**
 * Safe public artist lookup helper.
 * Resolves live artist profiles strictly by indexed `public_slug` FIRST,
 * then falls back cleanly to `public_code`, legacy `slug`, `artist_no`, UUID, `public_alias`/`alias`,
 * or server-only legacy resolver for permanent 301/308 redirects.
 * NEVER selects or returns PII columns (`name`, `stage_name`, `email`, `phone`, social handles).
 */
export async function findArtistBySlugOrId(customSupabase, rawId) {
  const client = customSupabase || supabasePublic;
  if (!rawId) return null;

  let decodedId = '';
  try {
    decodedId = decodeURIComponent(rawId).trim();
  } catch {
    decodedId = String(rawId).trim();
  }

  if (!decodedId) return null;

  // 1. Primary Indexed Public Slug Lookup (e.g. "abhi-k9x2")
  const normalizedTargetSlug = decodedId
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  if (normalizedTargetSlug) {
    const { data: publicSlugData, error: publicSlugErr } = await runSafeArtistQuery(client, (cols) =>
      cols.includes('public_slug')
        ? client
            .from('artists')
            .select(cols)
            .eq('is_live', true)
            .eq('public_slug', normalizedTargetSlug)
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null })
    );
    if (!publicSlugErr && publicSlugData) return publicSlugData;
  }

  // 2. Structured Public Code Lookup (e.g. "/artist/mgv-k9x2" or "/artist/MGV-K9X2")
  if (/^[a-z]{2,5}-[a-z0-9]{4,8}$/i.test(normalizedTargetSlug)) {
    const { data: codeData, error: codeErr } = await runSafeArtistQuery(client, (cols) =>
      cols.includes('public_code')
        ? client
            .from('artists')
            .select(cols)
            .eq('is_live', true)
            .ilike('public_code', normalizedTargetSlug)
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null })
    );
    if (!codeErr && codeData) return codeData;
  }

  const isUUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(decodedId);

  // 3. Direct UUID Lookup
  if (isUUID) {
    const { data } = await runSafeArtistQuery(client, (cols) =>
      client.from('artists').select(cols).eq('id', decodedId).limit(1).maybeSingle()
    );
    if (data) return data;
  }

  // 4. Direct artist_no or legacy numbered slug lookup (e.g. "31", "rohit_j live 23", "abhishek-live-31")
  const pureNumberMatch = decodedId.match(/^(\d+)$/);
  const artistPrefixMatch = decodedId.match(/^artist[-_\s]?(\d+)$/i);
  const trailingNumberMatch = decodedId.match(/[-_\s](\d+)$/);

  const candidateArtistNo = pureNumberMatch
    ? parseInt(pureNumberMatch[1], 10)
    : artistPrefixMatch
      ? parseInt(artistPrefixMatch[1], 10)
      : trailingNumberMatch
        ? parseInt(trailingNumberMatch[1], 10)
        : null;

  if (candidateArtistNo && candidateArtistNo > 0) {
    const { data: noData } = await runSafeArtistQuery(client, (cols) =>
      client.from('artists').select(cols).eq('artist_no', candidateArtistNo).limit(1).maybeSingle()
    );
    if (noData) return noData;
  }

  // Legacy bookmark compatibility
  if (decodedId.toLowerCase() === 'bollywood') {
    const { data: legacyBollywood } = await runSafeArtistQuery(client, (cols) =>
      client.from('artists').select(cols).eq('artist_no', 31).limit(1).maybeSingle()
    );
    if (legacyBollywood) return legacyBollywood;
  }

  // 5. Legacy `slug` / `public_alias` / name-redirect resolution
  const targetSlug = normalizedTargetSlug;
  const spaceSearch = decodedId.replace(/[-_.,()]+/g, ' ').replace(/\s+/g, ' ').trim();
  const token = (spaceSearch.split(/\s+/)[0] || '').replace(/[^A-Za-z0-9]/g, '');

  // Attempt A: Exact legacy `slug` match
  if (targetSlug) {
    const { data: slugData, error: slugErr } = await runSafeArtistQuery(client, (cols) =>
      cols.includes('slug')
        ? client.from('artists').select(cols).eq('is_live', true).eq('slug', targetSlug).limit(1).maybeSingle()
        : Promise.resolve({ data: null, error: null })
    );
    if (!slugErr && slugData) return slugData;
  }

  // Attempt B: Match against `public_alias` or anonymized `alias`
  if (spaceSearch) {
    const { data: aliasData } = await runSafeArtistQuery(client, (cols) => {
      const col = cols.includes('public_alias') ? 'public_alias' : 'alias';
      return client
        .from('artists')
        .select(cols)
        .eq('is_live', true)
        .ilike(col, `%${spaceSearch}%`)
        .limit(1)
        .maybeSingle();
    });
    if (aliasData) return aliasData;
  }

  // Attempt C: Bounded scan of anonymized aliases matching the first token
  if (token && token.length >= 2) {
    const { data: candidates } = await runSafeArtistQuery(client, (cols) => {
      const col = cols.includes('public_alias') ? 'public_alias' : 'alias';
      return client
        .from('artists')
        .select(cols)
        .eq('is_live', true)
        .ilike(col, `%${token}%`)
        .limit(20);
    });

    if (candidates && candidates.length > 0) {
      const exactSlug = candidates.find(
        (c) => c.public_slug === targetSlug || c.slug === targetSlug || getCanonicalArtistSlug(c) === targetSlug
      );
      if (exactSlug) return exactSlug;
      if (candidates.length === 1) return candidates[0];
    }
  }

  // Attempt D: Server-only legacy pre-anonymization name lookup (returns public columns only)
  const legacyMatch = await resolveLegacyArtistByNameServer(client, spaceSearch);
  if (legacyMatch) return legacyMatch;

  return null;
}
