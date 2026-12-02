/**
 * Deterministic yet collision-safe `[3-Letter Monogram] Live` generator & PII bio sanitizer
 * shared across Artist Onboarding, Admin Live Sync, and Admin Dashboard UI.
 */

const VALID_SHORT_MONOGRAM_RE = /^[A-Z0-9]{2,4}(?:\.?[A-Z0-9])*\s+Live$/i;
const LEAKING_TOKENS = new Set([
  'rohit', 'abhishek', 'vishall', 'karan', 'balaji', 'alfaiz',
  'vishnu', 'chetan', 'sumantra', 'killerbot', 'rajvi', 'akum',
  'sumit', 'rufian', 'aishh', 'ustad', 'abhi', 'niil', 'azmi',
]);

export function buildPublicAliasBase(fullName?: string | null): string {
  const cleaned = String(fullName || '')
    .replace(/^(singer|mr|ms|mrs|dr)\.?\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const alphaOnly = cleaned.replace(/[^A-Za-z]/g, '').toUpperCase();
  if (alphaOnly.length >= 3) return `${alphaOnly.slice(0, 3)} Live`;
  if (alphaOnly.length > 0) return `${alphaOnly.padEnd(3, 'X')} Live`;
  return 'ART Live';
}

export function isValidAnonymizedPublicAlias(candidate?: string | null): boolean {
  if (!candidate) return false;
  const norm = String(candidate).replace(/\s+/g, ' ').trim();
  if (!norm || norm.startsWith('@')) return false;
  if (!VALID_SHORT_MONOGRAM_RE.test(norm)) return false;
  const firstLower = norm.split(' ')[0].toLowerCase();
  return !LEAKING_TOKENS.has(firstLower);
}

export function generateUniquePublicAliasInSet(
  fullName: string | null | undefined,
  existingAliases: Set<string>
): string {
  const cleaned = String(fullName || '')
    .replace(/^(singer|mr|ms|mrs|dr)\.?\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const alphaOnly = cleaned.replace(/[^A-Za-z]/g, '').toUpperCase();
  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z]/g, '').toUpperCase())
    .filter(Boolean);

  let baseCode = 'ART';
  if (alphaOnly.length >= 3) baseCode = alphaOnly.slice(0, 3);
  else if (alphaOnly.length > 0) baseCode = alphaOnly.padEnd(3, 'X');

  const tryPick = (code: string, rawFull = false) => {
    const candidate = rawFull ? code : `${code} Live`;
    if (!existingAliases.has(candidate.toLowerCase())) {
      existingAliases.add(candidate.toLowerCase());
      return candidate;
    }
    return null;
  };

  // 1. First 3 letters (e.g. "AAR Live", "ABH Live")
  const p1 = tryPick(baseCode);
  if (p1) return p1;

  // 2. Word-initial variation (e.g. "ABS Live")
  if (words.length >= 2) {
    const p2 = tryPick(`${words[0].slice(0, 2)}${words[words.length - 1].slice(0, 1)}`.padEnd(3, 'X'));
    if (p2) return p2;
  }

  // 3. Consonant-only variation
  const consonants = alphaOnly.replace(/[AEIOU]/g, '');
  if (consonants.length >= 3) {
    const p3 = tryPick(consonants.slice(0, 3));
    if (p3) return p3;
  }

  // 4. Rotating 3rd letter A..Z (e.g. "ABX Live")
  const prefix2 = baseCode.slice(0, 2);
  for (let code = 65; code <= 90; code += 1) {
    const p4 = tryPick(`${prefix2}${String.fromCharCode(code)}`);
    if (p4) return p4;
  }

  // 5. Numeric fallback before Live (e.g. "ABH2 Live")
  let n = 2;
  while (true) {
    const p5 = tryPick(`${baseCode}${n} Live`, true);
    if (p5) return p5;
    n += 1;
  }
}

export async function generateUniquePublicAliasInDb(
  supabaseClient: any,
  fullName: string | null | undefined,
  excludeId?: string | null,
  preferredAlias?: string | null
): Promise<string> {
  const existing = new Set<string>();

  if (supabaseClient) {
    try {
      let res = await supabaseClient.from('artists').select('id, public_alias, alias').limit(500);
      if (res.error && String(res.error.code || '') === '42703') {
        res = await supabaseClient.from('artists').select('id, alias').limit(500);
      }
      if (!res.error && Array.isArray(res.data)) {
        for (const row of res.data) {
          if (excludeId && row.id === excludeId) continue;
          if (row.public_alias) existing.add(String(row.public_alias).trim().toLowerCase());
          if (row.alias) existing.add(String(row.alias).trim().toLowerCase());
        }
      }
    } catch {
      // ignore query failure and fall back to generated alias
    }
  }

  if (preferredAlias && isValidAnonymizedPublicAlias(preferredAlias)) {
    const normalized = `${String(preferredAlias).trim().split(/\s+/)[0].toUpperCase()} Live`;
    if (!existing.has(normalized.toLowerCase())) {
      return normalized;
    }
  }

  return generateUniquePublicAliasInSet(fullName, existing);
}

export function slugifyPublicAlias(publicAlias: string, uniqueHint?: string | number | null): string {
  const base = String(publicAlias || 'artist-live')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'artist-live';
  if (uniqueHint) {
    const suffix = String(uniqueHint).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
    if (suffix && !base.endsWith(`-${suffix}`)) {
      return `${base}-${suffix}`;
    }
  }
  return base;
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
      if (parts[0].length >= 4 && parts[1].length <= 2) {
        candidates.add(`${parts[0]} ${parts[1]}`);
      }
      const dedupFirst = parts[0].replace(/([a-z])\1+/gi, '$1');
      if (dedupFirst !== parts[0]) {
        candidates.add(`${dedupFirst} ${parts.slice(1).join(' ')}`);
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
