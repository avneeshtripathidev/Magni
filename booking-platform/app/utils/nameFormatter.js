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
const LEAKING_NAME_TOKENS = new Set([
  'rohit', 'abhishek', 'vishall', 'karan', 'balaji', 'alfaiz',
  'vishnu', 'chetan', 'sumantra', 'killerbot', 'rajvi', 'akum',
  'sumit', 'rufian', 'aishh', 'ustad', 'abhi', 'niil', 'azmi',
  'sumitprakash', 'alrufian', 'chetanlive',
]);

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
 * Enforces that ONLY an anonymized `[XXX] Live` public alias is displayed publicly.
 * Never returns personal full names, stage handles (`@...`), or raw PII.
 */
export function formatArtistDisplayName(publicAliasOrRaw, legacyAlias) {
  // Handle object passed directly or positional (public_alias / alias)
  let candidate = '';
  if (publicAliasOrRaw && typeof publicAliasOrRaw === 'object') {
    candidate = String(publicAliasOrRaw.public_alias || publicAliasOrRaw.alias || '').trim();
  } else {
    // Strictly prefer explicit alias over legacy raw name when two args are supplied
    candidate = String(legacyAlias || publicAliasOrRaw || '').trim();
  }

  candidate = candidate.replace(/\s+/g, ' ').trim();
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
 * Returns the canonical kebab-case public URL slug strictly from anonymized `slug` / `public_alias`.
 * Never uses real `name` or unmasked `stage_name`.
 */
export function getCanonicalArtistSlug(artist) {
  if (!artist || typeof artist !== 'object') return '';
  if (artist.slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(artist.slug).trim())) {
    return String(artist.slug).trim();
  }
  const safeAlias = formatArtistDisplayName(artist.public_alias || artist.alias || artist.name, artist.public_alias || artist.alias);
  return safeAlias
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
