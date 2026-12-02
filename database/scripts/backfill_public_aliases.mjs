import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { createClient } = require('../../booking-platform/node_modules/@supabase/supabase-js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

function loadEnvVars() {
  const envFiles = [
    path.join(ROOT_DIR, 'artist-portal', '.env.local'),
    path.join(ROOT_DIR, 'booking-platform', '.env.local'),
    path.join(ROOT_DIR, 'booking-platform', '.env'),
  ];
  const vars = { ...process.env };
  for (const file of envFiles) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !vars[m[1]]) {
        vars[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  }
  return vars;
}

const VALID_SHORT_MONOGRAM_RE = /^[A-Z0-9]{2,4}(\.?[A-Z0-9])*\s+Live$/i;
const LEAKING_NAME_TOKENS = [
  'rohit', 'abhishek', 'vishall', 'karan', 'balaji', 'alfaiz',
  'vishnu', 'chetan', 'sumantra', 'killerbot', 'rajvi', 'akum',
  'sumit', 'rufian', 'aishh', 'ustad', 'abhi', 'niil', 'azmi',
];

function isAlreadySafeMonogram(alias) {
  if (!alias) return false;
  const norm = String(alias).replace(/\s+/g, ' ').trim();
  if (!VALID_SHORT_MONOGRAM_RE.test(norm)) return false;
  if (norm.startsWith('@')) return false;
  const lower = norm.toLowerCase();
  if (LEAKING_NAME_TOKENS.some((tok) => lower.includes(tok))) return false;
  return true;
}

function generateUniquePublicAlias(fullName, existingSet) {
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
  if (alphaOnly.length >= 3) {
    baseCode = alphaOnly.slice(0, 3);
  } else if (alphaOnly.length > 0) {
    baseCode = alphaOnly.padEnd(3, 'X');
  }

  const tryCandidate = (codeOrFull, isFull = false) => {
    const candidate = isFull ? codeOrFull : `${codeOrFull} Live`;
    if (!existingSet.has(candidate.toLowerCase())) {
      existingSet.add(candidate.toLowerCase());
      return candidate;
    }
    return null;
  };

  // 1. Primary 3-letter monogram
  const first = tryCandidate(baseCode);
  if (first) return first;

  // 2. Multi-word initials variation (e.g. ABS Live)
  if (words.length >= 2) {
    const combo = `${words[0].slice(0, 2)}${words[words.length - 1].slice(0, 1)}`.padEnd(3, 'X');
    const c = tryCandidate(combo);
    if (c) return c;
  }

  // 3. Consonant extraction variation
  const consonants = alphaOnly.replace(/[AEIOU]/g, '');
  if (consonants.length >= 3) {
    const c = tryCandidate(consonants.slice(0, 3));
    if (c) return c;
  }

  // 4. First 2 letters + A..Z rotation (e.g. ABX Live)
  const prefix2 = baseCode.slice(0, 2);
  for (let code = 65; code <= 90; code += 1) {
    const c = tryCandidate(`${prefix2}${String.fromCharCode(code)}`);
    if (c) return c;
  }

  // 5. Numeric suffix fallback before Live (e.g. ABH2 Live)
  let n = 2;
  while (true) {
    const c = tryCandidate(`${baseCode}${n} Live`, true);
    if (c) return c;
    n += 1;
  }
}

function slugifyAlias(publicAlias, artistNo, usedSlugs) {
  let base = String(publicAlias)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  if (!base) base = 'artist-live';
  if (usedSlugs.has(base)) {
    base = artistNo ? `${base}-${artistNo}` : `${base}-${usedSlugs.size + 1}`;
  }
  usedSlugs.add(base);
  return base;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeAndAnonymizeBio(rawBio, realName, stageName, publicAlias, category) {
  if (!rawBio || typeof rawBio !== 'string') return '';
  let text = rawBio
    .replace(/https?:\/\/[^\s)]+/gi, '')
    .replace(/\b(?:www\.)?(?:instagram\.com|instagr\.am|youtube\.com|youtu\.be|facebook\.com|fb\.com|open\.spotify\.com|wa\.me|t\.me|twitter\.com|x\.com)\/[^\s)]*/gi, '')
    .replace(/\b(?:instagram|insta|ig|facebook|fb|youtube|yt|snapchat|snap|twitter|telegram|whatsapp|wa)\s*[:-]+\s*@?[A-Za-z0-9_.-]{2,}/gi, '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '')
    .replace(/(^|\s)@[A-Za-z0-9_.]{2,}/g, '$1')
    .replace(/(?:\+?\d[\d\s\-()]{6,}\d)/g, '');

  const candidates = new Set();
  for (const src of [realName, stageName]) {
    if (!src) continue;
    const cleaned = String(src)
      .replace(/^(singer|mr|ms|mrs|dr)\.?\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 3) {
      candidates.add(`${cleaned} Live`);
      candidates.add(cleaned);
    }
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      // Individual multi-char words >= 5 chars (skip ultra-generic short tokens)
      for (const w of parts) {
        if (w.length >= 5) {
          candidates.add(w);
          // Handle common double-letter typos like Vishall -> Vishal
          const dedup = w.replace(/([a-z])\1+/gi, '$1');
          if (dedup.length >= 5 && dedup !== w) candidates.add(dedup);
        }
      }
      // First name + 1-letter last initial e.g. "Vishnu R"
      if (parts[0].length >= 4 && parts[1].length <= 2) {
        candidates.add(`${parts[0]} ${parts[1]}`);
      }
      // Also replace "Vishal Pandey" when DB has "VISHALL PANDEY"
      const dedupFirst = parts[0].replace(/([a-z])\1+/gi, '$1');
      if (dedupFirst !== parts[0]) {
        candidates.add(`${dedupFirst} ${parts.slice(1).join(' ')}`);
      }
    }
  }

  // Replace longest matches first
  const sorted = Array.from(candidates).sort((a, b) => b.length - a.length);
  for (const phrase of sorted) {
    const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi');
    text = text.replace(re, publicAlias);
  }

  // Collapse duplicate alias repeats like "KAR Live Live"
  text = text
    .replace(new RegExp(`${escapeRegExp(publicAlias)}(?:\\s+${escapeRegExp(publicAlias)})+`, 'gi'), publicAlias)
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!text) {
    return `${publicAlias} is a verified ${category || 'live performer'} available for weddings, concerts, and private celebrations on Magnevents.`;
  }
  return text;
}

async function run() {
  const dryRun = process.argv.includes('--dry-run');
  const env = loadEnvVars();
  const mainUrl = env.MAIN_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const mainKey = env.MAIN_SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

  if (!mainUrl || !mainKey) {
    throw new Error('Missing MAIN_SUPABASE_URL / MAIN_SUPABASE_SERVICE_ROLE_KEY');
  }

  const sb = createClient(mainUrl, mainKey, { auth: { persistSession: false } });

  // Detect whether 018 SQL schema columns (`public_alias`, `slug`) already exist
  const probe = await sb.from('artists').select('id, public_alias, slug').limit(1);
  const hasPublicAliasCols = !probe.error;
  console.log(`Schema check: public_alias & slug columns present = ${hasPublicAliasCols}`);

  const { data: rows, error } = await sb
    .from('artists')
    .select(hasPublicAliasCols ? 'id, artist_no, name, stage_name, category, bio, alias, public_alias, slug, is_live' : 'id, artist_no, name, category, bio, alias, is_live')
    .order('artist_no', { ascending: true });

  if (error) throw error;

  const usedAliases = new Set();
  const usedSlugs = new Set();
  const plan = [];

  for (const row of rows || []) {
    const currentAlias = row.public_alias || row.alias || '';
    let nextAlias = '';

    if (isAlreadySafeMonogram(currentAlias)) {
      const normalized = `${currentAlias.trim().split(/\s+/)[0].toUpperCase()} Live`;
      if (!usedAliases.has(normalized.toLowerCase())) {
        usedAliases.add(normalized.toLowerCase());
        nextAlias = normalized;
      }
    }

    if (!nextAlias) {
      nextAlias = generateUniquePublicAlias(row.name || currentAlias || 'Artist', usedAliases);
    }

    const nextSlug = slugifyAlias(nextAlias, row.artist_no, usedSlugs);
    const nextBio = sanitizeAndAnonymizeBio(row.bio, row.name, row.stage_name, nextAlias, row.category);
    plan.push({
      id: row.id,
      artist_no: row.artist_no,
      is_live: row.is_live,
      oldName: row.name,
      oldAlias: row.alias,
      nextAlias,
      nextSlug,
      bioChanged: Boolean(row.bio !== undefined && nextBio !== row.bio),
      nextBio,
    });
  }

  console.table(
    plan.map((p) => ({
      '#': p.artist_no,
      live: p.is_live,
      realName: p.oldName,
      oldAlias: p.oldAlias,
      publicAlias: p.nextAlias,
      slug: p.nextSlug,
      bioScrubbed: p.bioChanged,
    }))
  );

  if (dryRun) {
    console.log('Dry-run complete. Re-run without --dry-run to apply updates.');
    return;
  }

  let updated = 0;
  for (const item of plan) {
    const payload = hasPublicAliasCols
      ? { public_alias: item.nextAlias, alias: item.nextAlias, slug: item.nextSlug }
      : { alias: item.nextAlias };
    if (item.bioChanged) {
      payload.bio = item.nextBio;
    }

    const { error: upErr } = await sb.from('artists').update(payload).eq('id', item.id);
    if (upErr) {
      console.error(`Failed updating ${item.id} (${item.nextAlias}):`, upErr.message);
    } else {
      updated += 1;
    }
  }

  console.log(`Updated ${updated}/${plan.length} artist rows in Main Supabase.`);
  if (!hasPublicAliasCols) {
    console.log(
      'NOTE: `alias` has been anonymized across all rows immediately. Run database/migrations/018_artist_public_alias_and_pii_lockdown.sql in Supabase SQL Editor to add `public_alias`, `slug`, triggers, `public_artists_view`, and column-level anon PII lockdown, then re-run this script if needed.'
    );
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
