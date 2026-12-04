/**
 * Collision-safe artist identity generator (`public_slug`, `public_code`, privacy-safe `public_alias`)
 * and bio PII sanitizer shared across Artist Onboarding, Profile API, and Main DB Sync.
 */

const VALID_SHORT_MONOGRAM_RE = /^[A-Z0-9]{2,4}(?:\.?[A-Z0-9])*\s+Live$/i;
const CODED_PUBLIC_ALIAS_RE =
  /^([A-Za-z0-9][A-Za-z0-9\s.&'-]{0,26}?)\s*(?:\[([A-Z]{2,5}-[A-Z0-9]{3,8})\]|•\s*([A-Z]{2,5}-[A-Z0-9]{3,8}))$/i;
const SAFE_ALNUM_HASH_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const GENERIC_STAGE_WORDS = new Set([
  'singer', 'performer', 'artist', 'live', 'music', 'musician',
  'dj', 'band', 'anchor', 'comedian', 'magician', 'instrumentalist',
  'bollywood', 'sufi', 'acoustic', 'unplugged', 'retro', 'new',
]);
const LEAKING_TOKENS = new Set([
  'rohit', 'abhishek', 'vishall', 'karan', 'balaji', 'alfaiz',
  'vishnu', 'chetan', 'sumantra', 'killerbot', 'rajvi', 'akum',
  'sumit', 'rufian', 'aishh', 'ustad', 'abhi', 'niil', 'azmi',
]);

export interface ArtistPublicIdentity {
  public_slug: string;
  public_code: string;
  public_alias: string;
  slug: string;
}

export function generateAlphanumericHash(length = 4): string {
  let out = '';
  const alphabetLen = SAFE_ALNUM_HASH_ALPHABET.length;
  for (let i = 0; i < length; i += 1) {
    let idx: number;
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      idx = buf[0] % alphabetLen;
    } else {
      idx = Math.floor(Math.random() * alphabetLen);
    }
    out += SAFE_ALNUM_HASH_ALPHABET[idx];
  }
  return out;
}

export function sanitizeStageTokens(
  rawStage?: string | null,
  rawName?: string | null
): { slugPrefix: string; displayLabel: string } {
  let cleaned = String(rawStage || rawName || '').trim();
  if (cleaned.startsWith('@') || /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(cleaned)) {
    cleaned = String(rawName || '').trim();
  }

  cleaned = cleaned
    .replace(/\s*(?:\[[A-Z]{2,5}-[A-Z0-9]{3,8}\]|•\s*[A-Z]{2,5}-[A-Z0-9]{3,8})\s*$/i, '')
    .replace(/^(singer|mr|ms|mrs|dr|pt|ustad)\.?\s+/i, '')
    .replace(/@[A-Za-z0-9_.]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z0-9]/g, ''))
    .filter(Boolean);

  const w1 = words[0] || '';
  const w2 = words[1] || '';

  let slugPrefix = 'mgv';
  let displayLabel = 'Performer';

  if (['dj', 'mc', 'rj'].includes(w1.toLowerCase()) && w2.length >= 2) {
    const safeW2 = w2.slice(0, 12);
    slugPrefix = `${w1.toLowerCase()}-${safeW2.toLowerCase()}`;
    displayLabel = `${w1.toUpperCase()} ${safeW2.charAt(0).toUpperCase()}${safeW2.slice(1).toLowerCase()}`;
  } else if (w1.length >= 2 && !GENERIC_STAGE_WORDS.has(w1.toLowerCase())) {
    const capped = w1.slice(0, 16);
    slugPrefix = capped.toLowerCase();
    displayLabel =
      capped.length <= 4 && capped === capped.toUpperCase()
        ? capped.toUpperCase()
        : `${capped.charAt(0).toUpperCase()}${capped.slice(1).toLowerCase()}`;
  } else if (w2.length >= 2 && !GENERIC_STAGE_WORDS.has(w2.toLowerCase())) {
    const capped = w2.slice(0, 16);
    slugPrefix = capped.toLowerCase();
    displayLabel = `${capped.charAt(0).toUpperCase()}${capped.slice(1).toLowerCase()}`;
  }

  slugPrefix =
    slugPrefix
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'mgv';

  return { slugPrefix, displayLabel };
}

export function buildArtistIdentityCandidate(input: {
  stageName?: string | null;
  fullName?: string | null;
  preferredCode?: string | null;
}): ArtistPublicIdentity {
  const { slugPrefix, displayLabel } = sanitizeStageTokens(input.stageName, input.fullName);
  const cleanPrefCode = String(input.preferredCode || '').trim().toUpperCase();
  const hash4 = /^[A-Z]{2,5}-([A-Z0-9]{4,8})$/.test(cleanPrefCode)
    ? cleanPrefCode.split('-')[1].toLowerCase()
    : generateAlphanumericHash(4);
  const publicCode = /^[A-Z]{2,5}-[A-Z0-9]{4,8}$/.test(cleanPrefCode)
    ? cleanPrefCode
    : `MGV-${hash4.toUpperCase()}`;
  const publicSlug = `${slugPrefix}-${hash4}`;
  const publicAlias = `${displayLabel} [${publicCode}]`;

  return {
    public_slug: publicSlug,
    public_code: publicCode,
    public_alias: publicAlias,
    slug: publicSlug,
  };
}

export function buildPublicAliasBase(fullName?: string | null, publicCode?: string | null): string {
  const { displayLabel } = sanitizeStageTokens('', fullName);
  if (publicCode) {
    return `${displayLabel} [${String(publicCode).trim().toUpperCase()}]`;
  }
  const code = `MGV-${generateAlphanumericHash(4).toUpperCase()}`;
  return `${displayLabel} [${code}]`;
}

export function generateUniquePublicAliasInSet(
  fullName: string | null | undefined,
  existingAliases: Set<string>
): string {
  for (let i = 0; i < 12; i += 1) {
    const cand = buildPublicAliasBase(fullName);
    if (!existingAliases.has(cand.toLowerCase())) {
      existingAliases.add(cand.toLowerCase());
      return cand;
    }
  }
  const fallback = buildPublicAliasBase(fullName, `MGV-${generateAlphanumericHash(6).toUpperCase()}`);
  existingAliases.add(fallback.toLowerCase());
  return fallback;
}

export function isValidAnonymizedPublicAlias(candidate?: string | null): boolean {
  if (!candidate) return false;
  const norm = String(candidate).replace(/\s+/g, ' ').trim();
  if (!norm || norm.startsWith('@')) return false;
  if (CODED_PUBLIC_ALIAS_RE.test(norm)) return true;
  if (!VALID_SHORT_MONOGRAM_RE.test(norm)) return false;
  const firstLower = norm.split(' ')[0].toLowerCase();
  return !LEAKING_TOKENS.has(firstLower);
}

/**
 * Generates a collision-checked `{ public_slug, public_code, public_alias, slug }` tuple
 * by actively verifying zero collisions against `public.artists`.
 */
export async function generateUniqueArtistIdentityInDb(
  supabaseClient: any,
  input: {
    stageName?: string | null;
    fullName?: string | null;
    preferredSlug?: string | null;
    preferredCode?: string | null;
  },
  excludeId?: string | null,
  maxAttempts = 12
): Promise<ArtistPublicIdentity> {
  const { slugPrefix, displayLabel } = sanitizeStageTokens(input.stageName, input.fullName);

  // If the artist already has a valid structured `public_slug` & `public_code`, preserve them cleanly if non-colliding
  const existingPrefSlug = String(input.preferredSlug || '').trim().toLowerCase();
  const existingPrefCode = String(input.preferredCode || '').trim().toUpperCase();

  const isPairFreeInDb = async (slugCand: string, codeCand: string): Promise<boolean> => {
    if (!supabaseClient) return true;
    try {
      let query = supabaseClient
        .from('artists')
        .select('id')
        .or(`public_slug.eq.${slugCand},public_code.eq.${codeCand},slug.eq.${slugCand}`)
        .limit(1);
      if (excludeId && !String(excludeId).startsWith('local-') && !String(excludeId).startsWith('demo-')) {
        query = query.neq('id', excludeId);
      }
      const res = await query;
      if (!res.error) {
        return !res.data || res.data.length === 0;
      }
      if (String(res.error.code || '') === '42703') {
        let legacyQuery = supabaseClient.from('artists').select('id').eq('slug', slugCand).limit(1);
        if (excludeId && !String(excludeId).startsWith('local-') && !String(excludeId).startsWith('demo-')) {
          legacyQuery = legacyQuery.neq('id', excludeId);
        }
        const legacyRes = await legacyQuery;
        return !legacyRes.error && (!legacyRes.data || legacyRes.data.length === 0);
      }
    } catch {
      // Allow local fallback if Supabase is unreachable
    }
    return true;
  };

  if (
    /^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4,8}$/.test(existingPrefSlug) &&
    /^[A-Z]{2,5}-[A-Z0-9]{4,8}$/.test(existingPrefCode)
  ) {
    if (await isPairFreeInDb(existingPrefSlug, existingPrefCode)) {
      return {
        public_slug: existingPrefSlug,
        public_code: existingPrefCode,
        public_alias: `${displayLabel} [${existingPrefCode}]`,
        slug: existingPrefSlug,
      };
    }
  }

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const hashLen = attempt >= maxAttempts - 2 ? 6 : 4;
    const hash = generateAlphanumericHash(hashLen);
    const codeCand = `MGV-${hash.toUpperCase()}`;
    const slugCand = `${slugPrefix}-${hash}`;
    if (await isPairFreeInDb(slugCand, codeCand)) {
      return {
        public_slug: slugCand,
        public_code: codeCand,
        public_alias: `${displayLabel} [${codeCand}]`,
        slug: slugCand,
      };
    }
  }

  // Deterministic time+random emergency fallback
  const emergencyHash = `${generateAlphanumericHash(3)}${Date.now().toString(36).slice(-3)}`;
  const publicCode = `MGV-${emergencyHash.toUpperCase()}`;
  const publicSlug = `${slugPrefix}-${emergencyHash}`;
  return {
    public_slug: publicSlug,
    public_code: publicCode,
    public_alias: `${displayLabel} [${publicCode}]`,
    slug: publicSlug,
  };
}

/**
 * Executes an artist insert/upsert/update with automatic retry on Postgres `23505` slug/code collisions
 * and automatic `42703` fallback if `public_slug` / `public_code` columns aren't migrated yet.
 */
export async function executeArtistWriteWithSlugRetry(
  supabaseClient: any,
  identitySeed: { stageName?: string | null; fullName?: string | null; excludeId?: string | null },
  basePayload: Record<string, any>,
  writeFn: (payloadToWrite: Record<string, any>) => Promise<{ data: any; error: any }>,
  maxRetries = 5
): Promise<{ data: any; error: any; payloadUsed: Record<string, any> }> {
  let workingPayload = { ...basePayload };

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    if (!workingPayload.public_slug || !workingPayload.public_code || attempt > 0) {
      const fresh = await generateUniqueArtistIdentityInDb(
        supabaseClient,
        {
          stageName: identitySeed.stageName,
          fullName: identitySeed.fullName,
          preferredSlug: attempt === 0 ? workingPayload.public_slug : null,
          preferredCode: attempt === 0 ? workingPayload.public_code : null,
        },
        identitySeed.excludeId
      );
      workingPayload = {
        ...workingPayload,
        public_slug: fresh.public_slug,
        public_code: fresh.public_code,
        public_alias: fresh.public_alias,
        alias: fresh.public_alias,
        slug: fresh.slug,
      };
    }

    const res = await writeFn(workingPayload);
    if (!res.error) {
      return { data: res.data, error: null, payloadUsed: workingPayload };
    }

    const code = String(res.error.code || '');
    const msg = String(res.error.message || '').toLowerCase();

    // Unique violation on slug / public_slug / public_code / public_alias -> regenerate & retry
    if (
      code === '23505' &&
      (msg.includes('public_slug') ||
        msg.includes('public_code') ||
        msg.includes('public_alias') ||
        msg.includes('slug'))
    ) {
      continue;
    }

    // Missing columns (`public_slug`, `public_code`, `public_alias`, `slug`) on un-migrated DB -> degrade cleanly
    if (
      code === '42703' ||
      msg.includes('public_slug') ||
      msg.includes('public_code') ||
      msg.includes('public_alias')
    ) {
      const { public_slug: _ps, public_code: _pc, public_alias: _pa, ...legacyPayload } = workingPayload;
      const legacyRes = await writeFn(legacyPayload);
      if (legacyRes.error && String(legacyRes.error.code || '') === '42703') {
        const { slug: _sl, ...minimalPayload } = legacyPayload;
        const minimalRes = await writeFn(minimalPayload);
        return { data: minimalRes.data, error: minimalRes.error, payloadUsed: minimalPayload };
      }
      return { data: legacyRes.data, error: legacyRes.error, payloadUsed: legacyPayload };
    }

    return { data: res.data, error: res.error, payloadUsed: workingPayload };
  }

  return {
    data: null,
    error: { message: 'Exceeded collision-retry attempts while generating unique public slug.' },
    payloadUsed: workingPayload,
  };
}

export async function generateUniquePublicAliasInDb(
  supabaseClient: any,
  fullName: string | null | undefined,
  excludeId?: string | null,
  preferredAlias?: string | null
): Promise<string> {
  const identity = await generateUniqueArtistIdentityInDb(
    supabaseClient,
    {
      stageName: preferredAlias,
      fullName,
    },
    excludeId
  );
  return identity.public_alias;
}

export function slugifyPublicAlias(publicAlias: string, uniqueHint?: string | number | null): string {
  const { slugPrefix } = sanitizeStageTokens(publicAlias, '');
  const cleanHint = String(uniqueHint || generateAlphanumericHash(4))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6);
  const hash4 = cleanHint || generateAlphanumericHash(4);
  return `${slugPrefix}-${hash4}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizePublicBio(
  rawBio?: string | null,
  realName?: string | null,
  publicAlias?: string | null
): string {
  if (!rawBio || typeof rawBio !== 'string') return '';
  let text = rawBio
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\b(?:www\.)?(?:instagram\.com|instagr\.am|youtube\.com|youtu\.be|facebook\.com|fb\.com|open\.spotify\.com|wa\.me|t\.me|twitter\.com|x\.com)\/[^\s)]*/gi, '')
    .replace(/\b(?:instagram|insta|ig|facebook|fb|youtube|yt|snapchat|snap|twitter|telegram|whatsapp|wa)\s*[:-]+\s*@?[A-Za-z0-9_.-]{2,}/gi, '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(^|\s)@[A-Za-z0-9_.]{2,}/g, '$1')
    .replace(/(?:\+?\d[\d\s\-()]{6,}\d)/g, '');

  if (realName && publicAlias) {
    const cleaned = String(realName)
      .replace(/^(singer|mr|ms|mrs|dr)\.?\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    const candidates = new Set<string>();
    if (cleaned.length >= 3) {
      candidates.add(`${cleaned} Live`);
      candidates.add(cleaned);
    }
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      for (const w of parts) {
        if (w.length >= 5) {
          candidates.add(w);
          const dedup = w.replace(/([a-z])\1+/gi, '$1');
          if (dedup.length >= 5 && dedup !== w) candidates.add(dedup);
        }
      }
    }
    for (const phrase of Array.from(candidates).sort((a, b) => b.length - a.length)) {
      text = text.replace(new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi'), publicAlias);
    }
    text = text.replace(
      new RegExp(`${escapeRegExp(publicAlias)}(?:\\s+${escapeRegExp(publicAlias)})+`, 'gi'),
      publicAlias
    );
  }

  return text.replace(/\s{2,}/g, ' ').trim();
}
