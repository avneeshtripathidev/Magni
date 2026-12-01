-- ==============================================================================
-- Migration 017: Enable Row-Level Security (RLS) Across All Public Tables
-- Target Project: ecwaqfsjajeidhslybdi (Magnevents Main Supabase)
-- Resolves: Supabase Security Advisor "rls_disabled_in_public" (Critical)
--           and locks down overly permissive anon policies without breaking
--           booking-platform (public anon) or admin-portal (authenticated/service_role).
--
-- Safe & Idempotent: Checks table existence with to_regclass() before altering,
-- drops unsafe USING(true) public policies, and verifies all tables at the end.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Safe Admin Check Helper (SECURITY DEFINER avoids recursive RLS lookups)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_magnevents_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_email TEXT := LOWER(COALESCE(auth.jwt() ->> 'email', ''));
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN TRUE;
  END IF;

  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF to_regclass('public.profiles') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = auth.uid()
         OR (jwt_email <> '' AND LOWER(email) = jwt_email)
    ) THEN
      RETURN TRUE;
    END IF;
  END IF;

  IF to_regclass('public.admin_allowed_emails') IS NOT NULL AND jwt_email <> '' THEN
    IF EXISTS (
      SELECT 1
      FROM public.admin_allowed_emails
      WHERE LOWER(email) = jwt_email
    ) THEN
      RETURN TRUE;
    END IF;
  END IF;

  RETURN FALSE;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. Sensitive / Internal / Admin-Only Tables (NO anon read, write, or delete)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  sensitive_tables TEXT[] := ARRAY[
    'emails',
    'payments',
    'notifications_outbox',
    'duplicate_approvals',
    'crawler_sources',
    'crawler_jobs',
    'discovered_urls',
    'discovered_artists',
    'discovered_events',
    'indexing_status',
    'crawl_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY sensitive_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
      EXECUTE format('GRANT ALL ON public.%I TO service_role;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);

      -- Drop known legacy permissive policies
      EXECUTE format('DROP POLICY IF EXISTS "Service role full access on %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Admins full access on %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service role full access" ON public.%I;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service full outbox" ON public.%I;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service full emails" ON public.%I;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service full payments" ON public.%I;', tbl);

      EXECUTE format(
        'CREATE POLICY "Service role full access on %s" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Admins full access on %s" ON public.%I FOR ALL TO authenticated USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- Special handling: profiles & admin_allowed_emails (admins full access + user sees own row)
DO $$
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.profiles FROM anon;
    GRANT ALL ON public.profiles TO service_role;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;

    DROP POLICY IF EXISTS "Service full profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Service role full access on profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Admins full access on profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

    CREATE POLICY "Service role full access on profiles"
      ON public.profiles FOR ALL TO service_role USING (true) WITH CHECK (true);
    CREATE POLICY "Admins full access on profiles"
      ON public.profiles FOR ALL TO authenticated
      USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());
    CREATE POLICY "Users can view own profile"
      ON public.profiles FOR SELECT TO authenticated
      USING (id = auth.uid());
  END IF;

  IF to_regclass('public.admin_allowed_emails') IS NOT NULL THEN
    ALTER TABLE public.admin_allowed_emails ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.admin_allowed_emails FROM anon;
    GRANT ALL ON public.admin_allowed_emails TO service_role;
    GRANT SELECT ON public.admin_allowed_emails TO authenticated;

    DROP POLICY IF EXISTS "Allow full access to admin_allowed_emails" ON public.admin_allowed_emails;
    DROP POLICY IF EXISTS "Service role full access on admin_allowed_emails" ON public.admin_allowed_emails;
    DROP POLICY IF EXISTS "Admins can check own status" ON public.admin_allowed_emails;

    CREATE POLICY "Service role full access on admin_allowed_emails"
      ON public.admin_allowed_emails FOR ALL TO service_role USING (true) WITH CHECK (true);
    CREATE POLICY "Admins can check own status"
      ON public.admin_allowed_emails FOR SELECT TO authenticated
      USING (LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));
  END IF;
END $$;

-- Lock down daily_visitor_summary view if present
DO $$
BEGIN
  IF to_regclass('public.daily_visitor_summary') IS NOT NULL THEN
    REVOKE ALL ON public.daily_visitor_summary FROM anon;
    GRANT SELECT ON public.daily_visitor_summary TO service_role, authenticated;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 3. Append-Only Submission / Telemetry Tables (anon can INSERT only; NO SELECT)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  append_tables TEXT[] := ARRAY[
    'bookings',
    'custom_form_responses',
    'analytics',
    'campaign_funnel_events',
    'wedding_inquiries'
  ];
BEGIN
  FOREACH tbl IN ARRAY append_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
      EXECUTE format('GRANT INSERT ON public.%I TO anon;', tbl);
      EXECUTE format('GRANT ALL ON public.%I TO service_role;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);

      -- Drop legacy permissive policies that allowed anon reads/updates/deletes
      EXECUTE format('DROP POLICY IF EXISTS "Allow full access to %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Public read %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Public create %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service full %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Public insert %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service role full access on %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Admins full access on %s" ON public.%I;', tbl, tbl);

      EXECUTE format(
        'CREATE POLICY "Public insert %s" ON public.%I FOR INSERT TO anon, authenticated WITH CHECK (true);',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Service role full access on %s" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Admins full access on %s" ON public.%I FOR ALL TO authenticated USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 4. Public Catalog & SEO Tables (anon SELECT only; NO anon INSERT/UPDATE/DELETE)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  catalog_tables TEXT[] := ARRAY[
    'artist_images',
    'artist_categories',
    'blogs',
    'seo_regions',
    'seo_cities',
    'seo_blogs',
    'pricing_plans',
    'service_categories',
    'service_page_settings',
    'service_videos',
    'custom_forms',
    'custom_form_fields',
    'top_ad_settings',
    'hero_slides',
    'campaign_offers',
    'states',
    'districts',
    'cities',
    'localities',
    'event_venues',
    'event_categories',
    'event_types',
    'booking_keywords',
    'seo_landing_pages'
  ];
BEGIN
  FOREACH tbl IN ARRAY catalog_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon;', tbl);
      EXECUTE format('GRANT SELECT ON public.%I TO anon;', tbl);
      EXECUTE format('GRANT ALL ON public.%I TO service_role;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);

      -- Drop overly permissive FOR ALL policies (e.g., from seo_engine_tables.sql)
      EXECUTE format('DROP POLICY IF EXISTS "Allow public access to %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Public read %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Service role full access on %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Admins full access on %s" ON public.%I;', tbl, tbl);

      EXECUTE format(
        'CREATE POLICY "Public read %s" ON public.%I FOR SELECT TO anon USING (true);',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Service role full access on %s" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Admins full access on %s" ON public.%I FOR ALL TO authenticated USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- Special handling: artists (anon can only SELECT live artists; admins & service_role manage all)
DO $$
BEGIN
  IF to_regclass('public.artists') IS NOT NULL THEN
    ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.artists FROM anon;
    GRANT SELECT ON public.artists TO anon;
    GRANT ALL ON public.artists TO service_role;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.artists TO authenticated;

    DROP POLICY IF EXISTS "Allow full access to artists" ON public.artists;
    DROP POLICY IF EXISTS "Public read active artists" ON public.artists;
    DROP POLICY IF EXISTS "Service full artists" ON public.artists;
    DROP POLICY IF EXISTS "Public read live artists" ON public.artists;
    DROP POLICY IF EXISTS "Service role full access on artists" ON public.artists;
    DROP POLICY IF EXISTS "Admins full access on artists" ON public.artists;

    CREATE POLICY "Public read live artists"
      ON public.artists FOR SELECT TO anon USING (is_live = true);
    CREATE POLICY "Service role full access on artists"
      ON public.artists FOR ALL TO service_role USING (true) WITH CHECK (true);
    CREATE POLICY "Admins full access on artists"
      ON public.artists FOR ALL TO authenticated
      USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 5. Safety Catch-All: Enable RLS on ANY other public table still missing RLS
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT c.relname AS table_name
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')
      AND c.relrowsecurity = false
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', rec.table_name);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', rec.table_name);
    EXECUTE format('GRANT ALL ON public.%I TO service_role;', rec.table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Service role full access on %s" ON public.%I;', rec.table_name, rec.table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Admins full access on %s" ON public.%I;', rec.table_name, rec.table_name);
    EXECUTE format(
      'CREATE POLICY "Service role full access on %s" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      rec.table_name, rec.table_name
    );
    EXECUTE format(
      'CREATE POLICY "Admins full access on %s" ON public.%I FOR ALL TO authenticated USING (public.is_magnevents_admin()) WITH CHECK (public.is_magnevents_admin());',
      rec.table_name, rec.table_name
    );
  END LOOP;
END $$;

-- Reload PostgREST schema cache & verify zero public tables lack RLS
NOTIFY pgrst, 'reload schema';

SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
ORDER BY c.relrowsecurity ASC, c.relname ASC;
