/**
 * Collision-safe artist identity generator for Admin Portal approvals & inserts.
 * Ensures every approved/created artist has unique `public_slug`, `public_code`, and PII-free `public_alias`.
 */

const SAFE_ALNUM_HASH_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const GENERIC_STAGE_WORDS = new Set([
  'singer', 'performer', 'artist', 'live', 'music', 'musician',
  'dj', 'band', 'anchor', 'comedian', 'magician', 'instrumentalist',
  'bollywood', 'sufi', 'acoustic', 'unplugged', 'retro', 'new',
]);

export interface AdminArtistPublicIdentity {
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
): Promise<AdminArtistPublicIdentity> {
  const { slugPrefix, displayLabel } = sanitizeStageTokens(input.stageName, input.fullName);
  const existingPrefSlug = String(input.preferredSlug || '').trim().toLowerCase();
  const existingPrefCode = String(input.preferredCode || '').trim().toUpperCase();

  const isFree = async (slugCand: string, codeCand: string): Promise<boolean> => {
    if (!supabaseClient) return true;
    try {
      let query = supabaseClient
        .from('artists')
        .select('id')
        .or(`public_slug.eq.${slugCand},public_code.eq.${codeCand},slug.eq.${slugCand}`)
        .limit(1);
      if (excludeId) query = query.neq('id', excludeId);
      const res = await query;
      if (!res.error) return !res.data || res.data.length === 0;
      if (String(res.error.code || '') === '42703') {
        return true;
      }
    } catch {
      return true;
    }
    return true;
  };

  if (
    /^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4,8}$/.test(existingPrefSlug) &&
    /^[A-Z]{2,5}-[A-Z0-9]{4,8}$/.test(existingPrefCode)
  ) {
    if (await isFree(existingPrefSlug, existingPrefCode)) {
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
    if (await isFree(slugCand, codeCand)) {
      return {
        public_slug: slugCand,
        public_code: codeCand,
        public_alias: `${displayLabel} [${codeCand}]`,
        slug: slugCand,
      };
    }
  }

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

export async function executeAdminArtistWriteWithSlugRetry(
  supabaseClient: any,
  identitySeed: { stageName?: string | null; fullName?: string | null; excludeId?: string | null },
  basePayload: Record<string, any>,
  writeFn: (payloadToWrite: Record<string, any>) => Promise<{ data?: any; error: any }>,
  maxRetries = 5
): Promise<{ data?: any; error: any; payloadUsed: Record<string, any> }> {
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

    if (
      code === '23505' &&
      (msg.includes('public_slug') ||
        msg.includes('public_code') ||
        msg.includes('public_alias') ||
        msg.includes('slug'))
    ) {
      continue;
    }

    if (
      code === '42703' ||
      msg.includes('public_slug') ||
      msg.includes('public_code') ||
      msg.includes('public_alias') ||
      msg.includes('slug')
    ) {
      const { public_slug: _ps, public_code: _pc, public_alias: _pa, slug: _sl, ...legacyPayload } = workingPayload;
      const legacyRes = await writeFn(legacyPayload);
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
