/**
 * Sanitizes free-text artist bios before public rendering or SEO emission.
 * Strips phone/WhatsApp numbers, email addresses, @social handles, and external URLs
 * to prevent disintermediation.
 */
export function sanitizePublicBio(rawBio) {
  if (!rawBio || typeof rawBio !== 'string') return '';
  return rawBio
    // Strip URLs and domain links (Instagram, YouTube, Spotify, WhatsApp, personal sites)
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\b(?:www\.)?(?:instagram\.com|instagr\.am|youtube\.com|youtu\.be|facebook\.com|fb\.com|open\.spotify\.com|wa\.me|t\.me|twitter\.com|x\.com)\/[^\s)]*/gi, '')
    // Strip social handle labels without full URL (e.g. "Instagram:- dj_chinna_1109", "IG: @foo")
    .replace(/\b(?:instagram|insta|ig|facebook|fb|youtube|yt|snapchat|snap|twitter|telegram|whatsapp|wa)\s*[:-]+\s*@?[A-Za-z0-9_.-]{2,}/gi, '')
    // Strip email addresses
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    // Strip @social handles
    .replace(/(^|\s)@[A-Za-z0-9_.]{2,}/g, '$1')
    // Strip phone / WhatsApp numbers (8+ digits with optional +, spaces, dashes, brackets)
    .replace(/(?:\+?\d[\d\s\-()]{6,}\d)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const VALID_SHORT_MONOGRAM_RE = /^[A-Z0-9]{2,4}(?:\.?[A-Z0-9])*\s+Live$/i;
const CODED_PUBLIC_ALIAS_RE =
  /^([A-Za-z0-9][A-Za-z0-9\s.&'-]{0,26}?)\s*(?:\[([A-Z]{2,5}-[A-Z0-9]{3,8})\]|•\s*([A-Z]{2,5}-[A-Z0-9]{3,8}))$/i;
const SAFE_ALNUM_HASH_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const GENERIC_STAGE_WORDS = new Set([
  'singer', 'performer', 'artist', 'live', 'music', 'musician',
  'dj', 'band', 'anchor', 'comedian', 'magician', 'instrumentalist',
  'bollywood', 'sufi', 'acoustic', 'unplugged', 'retro', 'new',
]);
const LEAKING_NAME_TOKENS = new Set([
  'rohit', 'abhishek', 'vishall', 'karan', 'balaji', 'alfaiz',
  'vishnu', 'chetan', 'sumantra', 'killerbot', 'rajvi', 'akum',
  'sumit', 'rufian', 'aishh', 'ustad', 'abhi', 'niil', 'azmi',
  'sumitprakash', 'alrufian', 'chetanlive',
]);

/**
 * Generates an unambiguous random lowercase alphanumeric hash (default 4 chars, e.g. "k9x2").
 */
export function generateAlphanumericHash(length = 4) {
  let out = '';
  const alphabetLen = SAFE_ALNUM_HASH_ALPHABET.length;
  for (let i = 0; i < length; i += 1) {
    let randIdx;
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      randIdx = buf[0] % alphabetLen;
    } else {
      randIdx = Math.floor(Math.random() * alphabetLen);
    }
    out += SAFE_ALNUM_HASH_ALPHABET[randIdx];
  }
  return out;
}

/**
 * Extracts a privacy-safe first/stage token without ever exposing surnames or legal full names.
 */
export function sanitizeStageTokens(rawStage, rawName) {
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

  slugPrefix = slugPrefix
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'mgv';

  return { slugPrefix, displayLabel };
}

/**
 * Generates a collision-ready `{ public_slug, public_code, public_alias, slug }` tuple.
 */
export function buildArtistIdentityPayload({ stageName, name, preferredCode } = {}) {
  const { slugPrefix, displayLabel } = sanitizeStageTokens(stageName, name);
  const cleanPrefCode = String(preferredCode || '').trim().toUpperCase();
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

/**
 * Generates a deterministic `[3-Letter Monogram] Live` public alias from any string.
 */
export function buildMonogramLiveAlias(seedText) {
  const cleaned = String(seedText || '')
    .replace(/^(singer|mr|ms|mrs|dr)\.?\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const alphaOnly = cleaned.replace(/[^A-Za-z]/g, '').toUpperCase();
  let code = 'ART';
  if (alphaOnly.length >= 3) {
    code = alphaOnly.slice(0, 3);
  } else if (alphaOnly.length > 0) {
    code = alphaOnly.padEnd(3, 'X');
  }
  return `${code} Live`;
}

/**
 * Enforces anonymized public display naming (`Abhi [MGV-K9X2]`, `Abhi • DJ-409`, or `[XXX] Live`).
 * Never returns personal full names, surnames, stage handles (`@...`), or raw PII.
 */
export function formatArtistDisplayName(publicAliasOrRaw, legacyAlias) {
  let candidate = '';
  let explicitCode = '';

  if (publicAliasOrRaw && typeof publicAliasOrRaw === 'object') {
    candidate = String(publicAliasOrRaw.public_alias || publicAliasOrRaw.alias || '').trim();
    explicitCode = String(publicAliasOrRaw.public_code || '').trim().toUpperCase();
  } else {
    // Strictly prefer explicit alias over legacy raw name when two args are supplied
    candidate = String(legacyAlias || publicAliasOrRaw || '').trim();
  }

  candidate = candidate.replace(/\s+/g, ' ').trim();

  if (candidate && !candidate.startsWith('@')) {
    const codedMatch = candidate.match(CODED_PUBLIC_ALIAS_RE);
    if (codedMatch) {
      const rawPrefix = codedMatch[1].trim();
      const matchedCode = (codedMatch[2] || codedMatch[3] || explicitCode || '').toUpperCase();
      const { displayLabel } = sanitizeStageTokens(rawPrefix, '');
      const safeLabel =
        rawPrefix.toLowerCase().endsWith(' live') && VALID_SHORT_MONOGRAM_RE.test(rawPrefix)
          ? rawPrefix
          : displayLabel;
      return candidate.includes('•') ? `${safeLabel} • ${matchedCode}` : `${safeLabel} [${matchedCode}]`;
    }
  }

  if (explicitCode) {
    const stageSeed =
      publicAliasOrRaw && typeof publicAliasOrRaw === 'object'
        ? (publicAliasOrRaw.public_alias || publicAliasOrRaw.alias || publicAliasOrRaw.stage_name || '')
        : candidate;
    const { displayLabel } = sanitizeStageTokens(stageSeed, '');
    return `${displayLabel} [${explicitCode}]`;
  }

  if (!candidate) return 'VIP Live';

  if (!candidate.startsWith('@') && VALID_SHORT_MONOGRAM_RE.test(candidate)) {
    const firstWord = candidate.split(' ')[0];
    const firstLower = firstWord.toLowerCase();
    if (!LEAKING_NAME_TOKENS.has(firstLower)) {
      return `${firstWord.toUpperCase()} Live`;
    }
  }

  // Fallback: force any non-monogram or leaked name into clean `[3-Letter] Live`
  return buildMonogramLiveAlias(candidate.replace(/^@/, ''));
}

/**
 * Returns the canonical kebab-case public URL slug strictly from `public_slug` -> `slug` -> `public_code` -> anonymized `public_alias`.
 * Never uses real `name` or unmasked `stage_name`.
 */
export function getCanonicalArtistSlug(artist) {
  if (!artist || typeof artist !== 'object') return '';
  if (artist.public_slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(artist.public_slug).trim().toLowerCase())) {
    return String(artist.public_slug).trim().toLowerCase();
  }
  if (artist.slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(artist.slug).trim().toLowerCase())) {
    return String(artist.slug).trim().toLowerCase();
  }
  if (artist.public_code) {
    const { slugPrefix } = sanitizeStageTokens(artist.public_alias || artist.alias || artist.stage_name, artist.name);
    const suffix = String(artist.public_code).trim().split('-').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (suffix) {
      return `${slugPrefix}-${suffix}`;
    }
  }
  const safeAlias = formatArtistDisplayName(artist.public_alias || artist.alias || artist.name, artist.public_alias || artist.alias);
  return safeAlias
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
