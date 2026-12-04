-- ==============================================================================
-- Migration 019: Unique Collision-Proof Artist `public_slug` & `public_code`
-- ==============================================================================
-- Safe & Idempotent: Run on BOTH:
--   1. Main Website Supabase (ecwaqfsjajeidhslybdi)
--   2. Artist Portal Supabase (hmqnohcambgqxesewaac)
--
-- Features:
--   1. Adds `public_slug`, `public_code`, `public_alias`, and `slug` columns.
--   2. Installs collision-safe DB generators & trigger so two artists sharing
--      the same first name (e.g. multiple "Abhi"s) always receive:
--        - Unique `public_slug`: `[sanitized-stage]-[4-char-hash]` (e.g. `abhi-k9x2`)
--        - Unique `public_code`: `MGV-[4-CHAR]` (e.g. `MGV-K9X2`)
--        - Privacy-safe `public_alias`: `Abhi [MGV-K9X2]` (NO legal surname PII)
--   3. Enforces NOT NULL + UNIQUE constraints & indexed lookups on
--      `public_slug` and `public_code`.
--   4. Backfills all existing artist rows safely while preserving legacy `slug`
--      compatibility for permanent 301/308 redirects, updates `public_artists_view`,
--      and maintains column-level PII lockdown for `anon`.
-- ==============================================================================

-- 1. Add required identity columns cleanly
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS public_alias TEXT;
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS public_slug TEXT;
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS public_code TEXT;

-- 2. Cryptographic/non-ambiguous 4-character alphanumeric hash helper (excludes 0/O/1/I/L)
CREATE OR REPLACE FUNCTION public.generate_artist_hash4(
  upper_case BOOLEAN DEFAULT FALSE
)
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
  alphabet CONSTANT TEXT := CASE
    WHEN upper_case THEN '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
    ELSE '23456789abcdefghjkmnpqrstuvwxyz'
  END;
  alpha_len CONSTANT INT := 31;
  out_hash TEXT := '';
  i INT;
  idx INT;
BEGIN
  FOR i IN 1..4 LOOP
    idx := 1 + FLOOR(RANDOM() * alpha_len)::INT;
    IF idx > alpha_len THEN idx := alpha_len; END IF;
    out_hash := out_hash || SUBSTRING(alphabet FROM idx FOR 1);
  END LOOP;
  RETURN out_hash;
END;
$$;

-- 3. Privacy-safe stage token extractor (NEVER exposes legal full names or surnames)
CREATE OR REPLACE FUNCTION public.sanitize_artist_stage_tokens(
  raw_stage TEXT,
  raw_name TEXT
)
RETURNS TABLE(slug_prefix TEXT, display_label TEXT)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  cleaned TEXT;
  words TEXT[];
  w1 TEXT;
  w2 TEXT;
  generic_words CONSTANT TEXT[] := ARRAY[
    'singer', 'performer', 'artist', 'live', 'music', 'musician',
    'dj', 'band', 'anchor', 'comedian', 'magician', 'instrumentalist',
    'bollywood', 'sufi', 'acoustic', 'unplugged', 'retro', 'new'
  ];
  s_prefix TEXT := '';
  d_label TEXT := '';
BEGIN
  -- Pick candidate prioritizing stage name when valid and not @handle / email / phone
  cleaned := TRIM(COALESCE(NULLIF(TRIM(raw_stage), ''), NULLIF(TRIM(raw_name), ''), ''));

  IF cleaned ~ '^@' OR cleaned ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' THEN
    cleaned := TRIM(COALESCE(raw_name, ''));
  END IF;

  -- Remove previously paired `[MGV-XXXX]` or `• MGV-XXXX` suffixes if re-normalizing
  cleaned := REGEXP_REPLACE(cleaned, '\s*(?:\[[A-Z]{2,5}-[A-Z0-9]{3,8}\]|•\s*[A-Z]{2,5}-[A-Z0-9]{3,8})\s*$', '', 'i');
  -- Strip honorifics & leftover symbols
  cleaned := REGEXP_REPLACE(cleaned, '^(singer|mr|ms|mrs|dr|pt|ustad)\.?\s+', '', 'i');
  cleaned := REGEXP_REPLACE(cleaned, '@[A-Za-z0-9_.]+', '', 'g');
  cleaned := REGEXP_REPLACE(cleaned, '\s+', ' ', 'g');
  cleaned := TRIM(cleaned);

  words := ARRAY(
    SELECT REGEXP_REPLACE(w, '[^A-Za-z0-9]', '', 'g')
    FROM unnest(REGEXP_SPLIT_TO_ARRAY(cleaned, '\s+')) AS w
    WHERE LENGTH(REGEXP_REPLACE(w, '[^A-Za-z0-9]', '', 'g')) > 0
  );

  w1 := COALESCE(words[1], '');
  w2 := COALESCE(words[2], '');

  -- Keep short DJ/MC/RJ persona + first moniker word (never 3rd surname)
  IF LOWER(w1) IN ('dj', 'mc', 'rj') AND LENGTH(w2) >= 2 THEN
    s_prefix := LOWER(w1 || '-' || LEFT(w2, 12));
    d_label := UPPER(w1) || ' ' || INITCAP(LEFT(w2, 14));
  ELSIF LENGTH(w1) >= 2 AND NOT (LOWER(w1) = ANY(generic_words)) THEN
    -- Cap length cleanly to prevent leaking compound names while preserving clear stage names like "Abhi"
    s_prefix := LOWER(LEFT(w1, 16));
    IF LENGTH(w1) <= 4 AND w1 = UPPER(w1) THEN
      d_label := UPPER(w1);
    ELSE
      d_label := INITCAP(LEFT(w1, 16));
    END IF;
  ELSIF LENGTH(w2) >= 2 AND NOT (LOWER(w2) = ANY(generic_words)) THEN
    s_prefix := LOWER(LEFT(w2, 16));
    d_label := INITCAP(LEFT(w2, 16));
  ELSE
    s_prefix := 'mgv';
    d_label := 'Performer';
  END IF;

  s_prefix := REGEXP_REPLACE(LOWER(s_prefix), '[^a-z0-9-]+', '-', 'g');
  s_prefix := REGEXP_REPLACE(s_prefix, '(^-+|-+$)', '', 'g');
  IF s_prefix = '' THEN
    s_prefix := 'mgv';
  END IF;

  slug_prefix := s_prefix;
  display_label := d_label;
  RETURN NEXT;
END;
$$;

-- 4. Collision-checked `public_code` generator (`MGV-XXXX`)
CREATE OR REPLACE FUNCTION public.generate_unique_artist_public_code(
  exclude_id UUID DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  attempt INT := 0;
  cand TEXT;
BEGIN
  LOOP
    attempt := attempt + 1;
    cand := 'MGV-' || public.generate_artist_hash4(TRUE);
    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE LOWER(public_code) = LOWER(cand)
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN cand;
    END IF;

    IF attempt >= 40 THEN
      cand := 'MGV-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));
      IF NOT EXISTS (
        SELECT 1 FROM public.artists
        WHERE LOWER(public_code) = LOWER(cand)
          AND (exclude_id IS NULL OR id <> exclude_id)
      ) THEN
        RETURN cand;
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- 5. Collision-checked `public_slug` generator (`[sanitized-stage]-[4-char-hash]`)
CREATE OR REPLACE FUNCTION public.generate_unique_artist_public_slug(
  raw_stage TEXT,
  raw_name TEXT,
  preferred_code TEXT DEFAULT NULL,
  exclude_id UUID DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prefix TEXT := 'mgv';
  hash_part TEXT;
  attempt INT := 0;
  cand TEXT;
BEGIN
  SELECT t.slug_prefix INTO prefix
  FROM public.sanitize_artist_stage_tokens(raw_stage, raw_name) AS t
  LIMIT 1;

  prefix := COALESCE(NULLIF(prefix, ''), 'mgv');

  -- Try deriving first hash candidate directly from preferred `public_code` (`MGV-K9X2` -> `k9x2`)
  hash_part := LOWER(REGEXP_REPLACE(SPLIT_PART(COALESCE(preferred_code, ''), '-', 2), '[^a-zA-Z0-9]', '', 'g'));
  IF LENGTH(hash_part) = 4 THEN
    cand := prefix || '-' || hash_part;
    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE (LOWER(public_slug) = LOWER(cand) OR LOWER(slug) = LOWER(cand))
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN cand;
    END IF;
  END IF;

  LOOP
    attempt := attempt + 1;
    hash_part := public.generate_artist_hash4(FALSE);
    cand := prefix || '-' || hash_part;

    IF NOT EXISTS (
      SELECT 1 FROM public.artists
      WHERE (LOWER(public_slug) = LOWER(cand) OR LOWER(slug) = LOWER(cand))
        AND (exclude_id IS NULL OR id <> exclude_id)
    ) THEN
      RETURN cand;
    END IF;

    IF attempt >= 40 THEN
      cand := prefix || '-' || LOWER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));
      IF NOT EXISTS (
        SELECT 1 FROM public.artists
        WHERE LOWER(public_slug) = LOWER(cand)
          AND (exclude_id IS NULL OR id <> exclude_id)
      ) THEN
        RETURN cand;
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- 6. Unified INSERT/UPDATE trigger guaranteeing zero duplicate key errors & PII masking
CREATE OR REPLACE FUNCTION public.assign_artist_public_identity_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  row_json JSONB;
  raw_stage TEXT;
  raw_name TEXT;
  safe_label TEXT := 'Performer';
  safe_prefix TEXT := 'mgv';
  code_suffix TEXT;
BEGIN
  row_json := to_jsonb(NEW);
  raw_stage := NULLIF(TRIM(COALESCE(row_json->>'stage_name', '')), '');
  raw_name := NULLIF(TRIM(COALESCE(NEW.name, '')), '');

  SELECT t.slug_prefix, t.display_label INTO safe_prefix, safe_label
  FROM public.sanitize_artist_stage_tokens(raw_stage, raw_name) AS t
  LIMIT 1;

  -- A. Assign/verify unique structured `public_code` (`MGV-XXXX`)
  IF NEW.public_code IS NULL OR TRIM(NEW.public_code) = ''
     OR EXISTS (
       SELECT 1 FROM public.artists
       WHERE LOWER(public_code) = LOWER(TRIM(NEW.public_code))
         AND (NEW.id IS NULL OR id <> NEW.id)
     ) THEN
    NEW.public_code := public.generate_unique_artist_public_code(NEW.id);
  ELSE
    NEW.public_code := UPPER(TRIM(NEW.public_code));
  END IF;

  -- B. Assign/verify unique `[stage]-[4-char]` `public_slug`
  IF NEW.public_slug IS NULL OR TRIM(NEW.public_slug) = ''
     OR NEW.public_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4,8}$'
     OR EXISTS (
       SELECT 1 FROM public.artists
       WHERE LOWER(public_slug) = LOWER(TRIM(NEW.public_slug))
         AND (NEW.id IS NULL OR id <> NEW.id)
     ) THEN
    NEW.public_slug := public.generate_unique_artist_public_slug(
      raw_stage,
      raw_name,
      NEW.public_code,
      NEW.id
    );
  ELSE
    NEW.public_slug := LOWER(TRIM(NEW.public_slug));
  END IF;

  -- C. Enforce anonymized unique `public_alias` paired with `public_code` (e.g. `Abhi [MGV-K9X2]`)
  IF NEW.public_alias IS NULL OR TRIM(NEW.public_alias) = '' OR NEW.public_alias ~ '^@'
     OR POSITION(UPPER(NEW.public_code) IN UPPER(NEW.public_alias)) = 0 THEN
    NEW.public_alias := COALESCE(NULLIF(safe_label, ''), 'Performer') || ' [' || NEW.public_code || ']';
  ELSE
    NEW.public_alias := TRIM(REGEXP_REPLACE(NEW.public_alias, '\s+', ' ', 'g'));
  END IF;

  -- Keep legacy `alias` synced to anonymized `public_alias` (no PII leak)
  NEW.alias := NEW.public_alias;

  -- Populate legacy `slug` if null/empty (preserve old legacy `slug` on UPDATE for redirect lookups if desired)
  IF NEW.slug IS NULL OR TRIM(NEW.slug) = '' THEN
    NEW.slug := NEW.public_slug;
  END IF;

  RETURN NEW;
END;
$$;

-- Replace legacy 018 trigger cleanly with unified 019 trigger
DROP TRIGGER IF EXISTS trg_artists_assign_public_alias ON public.artists;
DROP TRIGGER IF EXISTS trg_artists_assign_public_identity ON public.artists;
CREATE TRIGGER trg_artists_assign_public_identity
  BEFORE INSERT OR UPDATE OF name, public_alias, public_slug, public_code ON public.artists
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_artist_public_identity_trigger();

-- 7. Idempotent backfill for all existing artist records (Main DB & Portal DB safe)
DO $$
DECLARE
  rec RECORD;
  row_stage TEXT;
  safe_label TEXT;
  safe_prefix TEXT;
  new_code TEXT;
  new_public_slug TEXT;
  new_public_alias TEXT;
  legacy_slug_val TEXT;
  has_stage_name BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'artists' AND column_name = 'stage_name'
  ) INTO has_stage_name;

  -- Disable trigger temporarily during controlled backfill so legacy `slug` can be preserved if needed
  ALTER TABLE public.artists DISABLE TRIGGER trg_artists_assign_public_identity;

  FOR rec IN
    SELECT
      id,
      name,
      alias,
      public_alias,
      slug,
      public_slug,
      public_code,
      CASE WHEN has_stage_name THEN (to_jsonb(artists)->>'stage_name') ELSE NULL END AS stage_name_val
    FROM public.artists
    ORDER BY created_at ASC NULLS LAST, id ASC
  LOOP
    row_stage := NULLIF(TRIM(COALESCE(rec.stage_name_val, '')), '');

    -- If row already has valid unique `public_code`, keep it; otherwise assign fresh code
    IF rec.public_code IS NOT NULL AND TRIM(rec.public_code) <> ''
       AND NOT EXISTS (
         SELECT 1 FROM public.artists a
         WHERE LOWER(a.public_code) = LOWER(TRIM(rec.public_code)) AND a.id <> rec.id
       ) THEN
      new_code := UPPER(TRIM(rec.public_code));
    ELSE
      new_code := public.generate_unique_artist_public_code(rec.id);
    END IF;

    SELECT t.slug_prefix, t.display_label INTO safe_prefix, safe_label
    FROM public.sanitize_artist_stage_tokens(row_stage, rec.name) AS t
    LIMIT 1;

    -- Keep valid unique `public_slug` (`[stage]-[4+ alnum]`); otherwise generate collision-proof slug
    IF rec.public_slug IS NOT NULL
       AND rec.public_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4,8}$'
       AND NOT EXISTS (
         SELECT 1 FROM public.artists a
         WHERE LOWER(a.public_slug) = LOWER(TRIM(rec.public_slug)) AND a.id <> rec.id
       ) THEN
      new_public_slug := LOWER(TRIM(rec.public_slug));
    ELSE
      new_public_slug := public.generate_unique_artist_public_slug(row_stage, rec.name, new_code, rec.id);
    END IF;

    new_public_alias := COALESCE(NULLIF(safe_label, ''), 'Performer') || ' [' || new_code || ']';

    -- Preserve unique pre-migration `slug` if already populated so legacy routes can 301 redirect cleanly
    legacy_slug_val := COALESCE(
      NULLIF(TRIM(LOWER(rec.slug)), ''),
      NULLIF(REGEXP_REPLACE(LOWER(REGEXP_REPLACE(COALESCE(rec.alias, ''), '[^a-z0-9]+', '-', 'g')), '(^-+|-+$)', '', 'g'), ''),
      new_public_slug
    );

    -- If derived legacy slug collides with another row's legacy `slug`, fall back to `new_public_slug`
    IF EXISTS (
      SELECT 1 FROM public.artists a
      WHERE LOWER(a.slug) = LOWER(legacy_slug_val) AND a.id <> rec.id
    ) THEN
      legacy_slug_val := new_public_slug;
    END IF;

    UPDATE public.artists
    SET
      public_code = new_code,
      public_slug = new_public_slug,
      public_alias = new_public_alias,
      alias = new_public_alias,
      slug = legacy_slug_val
    WHERE id = rec.id;
  END LOOP;

  ALTER TABLE public.artists ENABLE TRIGGER trg_artists_assign_public_identity;
END $$;

-- 8. Enforce NOT NULL + UNIQUE database constraints & B-tree indexes
ALTER TABLE public.artists ALTER COLUMN public_alias SET NOT NULL;
ALTER TABLE public.artists ALTER COLUMN public_slug SET NOT NULL;
ALTER TABLE public.artists ALTER COLUMN public_code SET NOT NULL;

ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS uq_artists_public_slug;
ALTER TABLE public.artists ADD CONSTRAINT uq_artists_public_slug UNIQUE (public_slug);

ALTER TABLE public.artists DROP CONSTRAINT IF EXISTS uq_artists_public_code;
ALTER TABLE public.artists ADD CONSTRAINT uq_artists_public_code UNIQUE (public_code);

DROP INDEX IF EXISTS idx_artists_public_slug_lower_unique;
CREATE UNIQUE INDEX idx_artists_public_slug_lower_unique ON public.artists (LOWER(public_slug));

DROP INDEX IF EXISTS idx_artists_public_code_lower_unique;
CREATE UNIQUE INDEX idx_artists_public_code_lower_unique ON public.artists (LOWER(public_code));

DROP INDEX IF EXISTS idx_artists_public_slug;
CREATE INDEX idx_artists_public_slug ON public.artists (public_slug);

DROP INDEX IF EXISTS idx_artists_public_code;
CREATE INDEX idx_artists_public_code ON public.artists (public_code);

-- Keep helpful 018 uniqueness on public_alias
DROP INDEX IF EXISTS idx_artists_public_alias_unique;
CREATE UNIQUE INDEX idx_artists_public_alias_unique ON public.artists (LOWER(public_alias));

-- 9. Update PII-Free Public View (`public_artists_view`) to include `public_slug` & `public_code`
DROP VIEW IF EXISTS public.public_artists_view;
CREATE VIEW public.public_artists_view
WITH (security_invoker = false) AS
SELECT
  id,
  artist_no,
  public_slug,
  public_code,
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

-- 10. Column-Level PII Lockdown on `public.artists` for `anon`
-- Guarantees anonymous/public reads NEVER select legal `name`, `stage_name`,
-- `email`, `phone_no`, `contact_person`, `address`, or social handles.
DO $$
DECLARE
  safe_cols TEXT := '';
  col_name TEXT;
  candidate_safe_cols TEXT[] := ARRAY[
    'id', 'artist_no', 'public_slug', 'public_code', 'slug', 'public_alias', 'alias',
    'category', 'sub_category', 'sub_categories', 'performing_language', 'languages',
    'city', 'state', 'rating', 'successful_bookings', 'price_min', 'price_max',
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
