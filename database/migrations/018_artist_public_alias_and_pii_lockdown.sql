-- ==============================================================================
-- Migration 018: Artist Anonymization, Public Alias Generation & PII Lockdown
-- ==============================================================================
-- Safe & Idempotent: Run on Main Website Supabase (ecwaqfsjajeidhslybdi) AND
-- Artist Portal Supabase (hmqnohcambgqxesewaac) via Supabase SQL Editor.
--
-- Features:
--   1. Adds `public_alias` & `slug` columns to `public.artists`.
--   2. Installs deterministic, collision-safe `[3-Letter Monogram] Live`
--      generator function (`generate_unique_artist_public_alias`) + INSERT/UPDATE trigger.
--   3. Backfills all existing artist rows with unique `[XXX] Live` aliases
--      and anonymized slugs (`xxx-live`).
--   4. Locks down `public.artists` PII columns from `anon` via column-level
--      privileges AND exposes `public.public_artists_view` (ZERO PII).
-- ==============================================================================

-- 1. Add required columns cleanly
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS public_alias TEXT;
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS slug TEXT;

-- 2. Deterministic yet collision-safe `[3-Letter Monogram] Live` generator
CREATE OR REPLACE FUNCTION public.generate_unique_artist_public_alias(
  raw_name TEXT,
  exclude_id UUID DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cleaned TEXT;
  alpha_only TEXT;
  words TEXT[];
  w_count INT;
  base_code TEXT := '';
  candidate_code TEXT;
  candidate_alias TEXT;
  consonants TEXT;
  suffix_num INT := 2;
  letter_idx INT;
BEGIN
  cleaned := REGEXP_REPLACE(COALESCE(raw_name, ''), '\s+', ' ', 'g');
  cleaned := TRIM(cleaned);

  -- Strip non-alphabetic characters to build 3-letter base monogram
  alpha_only := UPPER(REGEXP_REPLACE(cleaned, '[^A-Za-z]', '', 'g'));
  words := ARRAY(
    SELECT w FROM unnest(REGEXP_SPLIT_TO_ARRAY(cleaned, '\s+')) AS w
    WHERE LENGTH(REGEXP_REPLACE(w, '[^A-Za-z]', '', 'g')) > 0
  );
  w_count := COALESCE(array_length(words, 1), 0);

  IF LENGTH(alpha_only) >= 3 THEN
    base_code := SUBSTRING(alpha_only FROM 1 FOR 3);
  ELSIF LENGTH(alpha_only) > 0 THEN
    base_code := RPAD(alpha_only, 3, 'X');
  ELSE
    base_code := 'ART';
  END IF;

  -- Try primary candidate: "[3-LETTER] Live"
  candidate_alias := base_code || ' Live';
  IF NOT EXISTS (
    SELECT 1 FROM public.artists
    WHERE LOWER(public_alias) = LOWER(candidate_alias)
      AND (exclude_id IS NULL OR id <> exclude_id)
  ) THEN
    RETURN candidate_alias;
  END IF;

  -- Try 3-letter word initials + first-word consonant combinations
  IF w_count >= 2 THEN
    candidate_code := UPPER(
      SUBSTRING(REGEXP_REPLACE(words[1], '[^A-Za-z]', '', 'g') FROM 1 FOR 2) ||
      SUBSTRING(REGEXP_REPLACE(words[w_count], '[^A-Za-z]', '', 'g') FROM 1 FOR 1)
    );
    IF LENGTH(candidate_code) = 3 THEN
      candidate_alias := candidate_code || ' Live';
      IF NOT EXISTS (
        SELECT 1 FROM public.artists
        WHERE LOWER(public_alias) = LOWER(candidate_alias)
          AND (exclude_id IS NULL OR id <> exclude_id)
      ) THEN
        RETURN candidate_alias;
      END IF;
    END IF;
  END IF;

  -- Try consonants extracted from cleaned alphabetic name
  consonants := UPPER(REGEXP_REPLACE(alpha_only, '[AEIOU]', '', 'g'));
  IF LENGTH(consonants) >= 3 THEN
    candidate_code := SUBSTRING(consonants FROM 1 FOR 3);
    candidate_alias := candidate_code || ' Live';
    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE LOWER(public_alias) = LOWER(candidate_alias)
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN candidate_alias;
    END IF;
  END IF;

  -- Try rotating 3rd letter A..Z using first 2 letters (e.g. ABX Live)
  FOR letter_idx IN 65..90 LOOP
    candidate_code := SUBSTRING(base_code FROM 1 FOR 2) || CHR(letter_idx);
    candidate_alias := candidate_code || ' Live';
    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE LOWER(public_alias) = LOWER(candidate_alias)
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN candidate_alias;
    END IF;
  END LOOP;

  -- Numeric variation before "Live" (e.g. ABH2 Live, ABH3 Live...)
  LOOP
    candidate_alias := base_code || suffix_num::TEXT || ' Live';
    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE LOWER(public_alias) = LOWER(candidate_alias)
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN candidate_alias;
    END IF;
    suffix_num := suffix_num + 1;
  END LOOP;
END;
$$;

-- 3. Trigger fallback to guarantee `public_alias` & anonymized `slug` on every INSERT/UPDATE
CREATE OR REPLACE FUNCTION public.assign_artist_public_alias_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  generated_alias TEXT;
  base_slug TEXT;
BEGIN
  IF NEW.public_alias IS NULL OR TRIM(NEW.public_alias) = '' OR NEW.public_alias ~ '^@' THEN
    generated_alias := public.generate_unique_artist_public_alias(
      COALESCE(NULLIF(TRIM(NEW.name), ''), 'Artist'),
      NEW.id
    );
    NEW.public_alias := generated_alias;
  ELSE
    NEW.public_alias := TRIM(REGEXP_REPLACE(NEW.public_alias, '\s+', ' ', 'g'));
  END IF;

  -- Sync `alias` column too if table has it so legacy queries never expose PII
  NEW.alias := NEW.public_alias;

  -- Enforce anonymized slug derived strictly from public_alias (never full name)
  base_slug := LOWER(REGEXP_REPLACE(NEW.public_alias, '[^a-zA-Z0-9]+', '-', 'g'));
  base_slug := REGEXP_REPLACE(base_slug, '(^-+|-+$)', '', 'g');
  IF base_slug = '' THEN
    base_slug := 'artist-live';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.artists
    WHERE slug = base_slug AND (NEW.id IS NULL OR id <> NEW.id)
  ) THEN
    NEW.slug := base_slug || '-' || SUBSTRING(REPLACE(COALESCE(NEW.id::TEXT, gen_random_uuid()::TEXT), '-', '') FROM 1 FOR 4);
  ELSE
    NEW.slug := base_slug;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_artists_assign_public_alias ON public.artists;
CREATE TRIGGER trg_artists_assign_public_alias
  BEFORE INSERT OR UPDATE OF name, public_alias, slug ON public.artists
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_artist_public_alias_trigger();

-- 4. One-time backfill for all existing rows where `public_alias` is NULL or exposes real name / social handle
DO $$
DECLARE
  rec RECORD;
  norm_alias TEXT;
  is_valid_monogram BOOLEAN;
  new_public_alias TEXT;
  new_slug TEXT;
BEGIN
  FOR rec IN
    SELECT id, name, alias, public_alias
    FROM public.artists
    ORDER BY created_at ASC NULLS LAST, id ASC
  LOOP
    norm_alias := TRIM(REGEXP_REPLACE(COALESCE(rec.public_alias, rec.alias, ''), '\s+', ' ', 'g'));

    -- Keep existing short anonymized monogram + "Live" codes (2-4 uppercase alphanumeric chars, e.g. VIP Live, HR Live, AAR Live, H24 Live)
    is_valid_monogram := (
      norm_alias ~ '^[A-Z0-9]{2,4}(\.?[A-Z0-9])*\s+[Ll][Ii][Vv][Ee]$'
      AND norm_alias !~ '^@'
      AND LOWER(norm_alias) NOT LIKE '%rohit%'
      AND LOWER(norm_alias) NOT LIKE '%abhishek%'
      AND LOWER(norm_alias) NOT LIKE '%vishall%'
      AND LOWER(norm_alias) NOT LIKE '%karan%'
      AND LOWER(norm_alias) NOT LIKE '%balaji%'
      AND LOWER(norm_alias) NOT LIKE '%alfaiz%'
      AND LOWER(norm_alias) NOT LIKE '%azmi%'
    );

    IF is_valid_monogram THEN
      new_public_alias := REGEXP_REPLACE(UPPER(SPLIT_PART(norm_alias, ' ', 1)), '\s+', '', 'g') || ' Live';
      IF EXISTS (SELECT 1 FROM public.artists WHERE LOWER(public_alias) = LOWER(new_public_alias) AND id <> rec.id) THEN
        new_public_alias := public.generate_unique_artist_public_alias(COALESCE(NULLIF(TRIM(rec.name), ''), norm_alias), rec.id);
      END IF;
    ELSE
      new_public_alias := public.generate_unique_artist_public_alias(COALESCE(NULLIF(TRIM(rec.name), ''), 'Artist'), rec.id);
    END IF;

    new_slug := REGEXP_REPLACE(LOWER(REGEXP_REPLACE(new_public_alias, '[^a-zA-Z0-9]+', '-', 'g')), '(^-+|-+$)', '', 'g');
    IF EXISTS (SELECT 1 FROM public.artists WHERE slug = new_slug AND id <> rec.id) THEN
      new_slug := new_slug || '-' || SUBSTRING(REPLACE(rec.id::TEXT, '-', '') FROM 1 FOR 4);
    END IF;

    UPDATE public.artists
    SET
      public_alias = new_public_alias,
      alias = new_public_alias,
      slug = new_slug
    WHERE id = rec.id;
  END LOOP;
END $$;

-- 5. Enforce NOT NULL + UNIQUE constraints on `public_alias` and `slug`
ALTER TABLE public.artists ALTER COLUMN public_alias SET NOT NULL;

DROP INDEX IF EXISTS idx_artists_public_alias_unique;
CREATE UNIQUE INDEX idx_artists_public_alias_unique ON public.artists (LOWER(public_alias));

DROP INDEX IF EXISTS idx_artists_slug_unique;
CREATE UNIQUE INDEX idx_artists_slug_unique ON public.artists (LOWER(slug));

-- 6. Restricted Public Read-Only View (`public_artists_view`) — ZERO PII
DROP VIEW IF EXISTS public.public_artists_view;
CREATE VIEW public.public_artists_view
WITH (security_invoker = false) AS
SELECT
  id,
  artist_no,
  slug,
  public_alias,
  category,
  sub_category,
  sub_categories,
  performing_language,
  languages,
  city,
  state,
  rating,
  successful_bookings,
  price_min,
  price_max,
  original_price,
  exclusive_price,
  bio,
  cover_image_url,
  cloudflare_video_url,
  video_url,
  is_featured,
  is_trending,
  is_artist_of_month,
  is_live,
  available_bookings,
  created_at,
  updated_at
FROM public.artists
WHERE is_live = true;

REVOKE ALL ON public.public_artists_view FROM PUBLIC;
GRANT SELECT ON public.public_artists_view TO anon, authenticated, service_role;

-- 7. Column-Level PII Lockdown on `public.artists` for `anon`
-- Prevents any public client/API call using anon key from SELECTing name, stage_name,
-- email, phone_no, phone_no_alt, contact_person, address, locality, or social handles.
DO $$
DECLARE
  safe_cols TEXT := '';
  col_name TEXT;
  candidate_safe_cols TEXT[] := ARRAY[
    'id', 'artist_no', 'slug', 'public_alias', 'category', 'sub_category',
    'sub_categories', 'performing_language', 'languages', 'city', 'state',
    'rating', 'successful_bookings', 'price_min', 'price_max',
    'original_price', 'exclusive_price', 'bio', 'cover_image_url',
    'profile_image_url', 'cloudflare_video_url', 'video_url', 'is_featured',
    'is_trending', 'is_artist_of_month', 'is_live', 'available_bookings',
    'created_at', 'updated_at'
  ];
BEGIN
  FOREACH col_name IN ARRAY candidate_safe_cols LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'artists' AND column_name = col_name
    ) THEN
      safe_cols := safe_cols || CASE WHEN safe_cols = '' THEN '' ELSE ', ' END || quote_ident(col_name);
    END IF;
  END LOOP;

  IF safe_cols <> '' THEN
    EXECUTE 'REVOKE SELECT ON public.artists FROM anon;';
    EXECUTE format('GRANT SELECT (%s) ON public.artists TO anon;', safe_cols);
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
