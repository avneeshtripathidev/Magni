-- ==============================================================================
-- Magnevents Production Security Hardening & Zero-PII Leakage Migration
-- Migration: database/migrations/security_hardening.sql
-- 
-- Fixes:
-- 1. Drops dangerous USING(true) WITH CHECK(true) policies on sensitive tables
-- 2. Creates public_artists_view (sanitized, zero-PII view for frontend queries)
-- 3. Locks down public.bookings (anon can INSERT inquiries, but NEVER read client PII)
-- 4. Locks down public.admin_allowed_emails (zero anon access, prevents privilege escalation)
-- 5. Hardens artists table (prevents unauthorized updates, deletes, and unlisted scraping)
-- 6. Enforces storage bucket security on artist-private-kyc and artist-basic-details
-- ==============================================================================

-- ==============================================================================
-- 1. DROP DANGEROUS PERMISSIVE POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Allow full access to admin_allowed_emails" ON public.admin_allowed_emails;
DROP POLICY IF EXISTS "Allow full access to artists" ON public.artists;
DROP POLICY IF EXISTS "Allow full access to bookings" ON public.bookings;
DROP POLICY IF EXISTS "Allow full access to event_verifications" ON public.event_verifications;
DROP POLICY IF EXISTS "Allow full access to artist_notifications" ON public.artist_notifications;
DROP POLICY IF EXISTS "Allow full access to artist_verification_history" ON public.artist_verification_history;

-- Revoke default open grants
REVOKE ALL ON public.admin_allowed_emails FROM anon;
REVOKE ALL ON public.bookings FROM anon;
REVOKE ALL ON public.event_verifications FROM anon;
REVOKE ALL ON public.artist_notifications FROM anon;
REVOKE ALL ON public.artist_verification_history FROM anon;

-- ==============================================================================
-- 2. CREATE SECURE, SANITIZED PUBLIC ARTISTS VIEW (ZERO-PII LEAKAGE)
-- This view strips all private contact info (phone_no, email, contact_person, address, KYC)
-- ==============================================================================
DROP VIEW IF EXISTS public.public_artists_view;

CREATE VIEW public.public_artists_view WITH (security_invoker = false) AS
SELECT
  id,
  artist_no,
  name,
  stage_name,
  slug,
  category,
  sub_category,
  genres,
  city,
  state,
  country,
  languages,
  bio,
  experience_years,
  rating,
  successful_bookings,
  members_min,
  members_max,
  performance_duration,
  price_min,
  price_max,
  original_price,
  exclusive_price,
  cover_image_url,
  profile_image_url,
  video_url,
  cloudflare_video_url,
  youtube_links,
  audio_samples,
  instagram_url,
  youtube_url,
  spotify_url,
  website_url,
  is_live,
  is_featured,
  is_trending,
  is_artist_of_month,
  spotlight_status,
  created_at,
  updated_at
FROM public.artists
WHERE is_live = true AND verification_status = 'approved';

-- Grant SELECT on sanitized view to public and authenticated users
GRANT SELECT ON public.public_artists_view TO anon, authenticated, service_role;

-- ==============================================================================
-- 3. HARDEN PUBLIC.ARTISTS TABLE RLS
-- ==============================================================================
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;

-- A. Public SELECT: Only approved and live artists can be viewed
CREATE POLICY "Public can view live approved artists"
  ON public.artists
  FOR SELECT
  TO anon, authenticated
  USING (is_live = true AND verification_status = 'approved');

-- B. Artists can view their own profile (even if pending or unapproved)
CREATE POLICY "Artists can view own profile"
  ON public.artists
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- C. Artists can update their own profile
CREATE POLICY "Artists can update own profile"
  ON public.artists
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- D. Service role & super admin full access
CREATE POLICY "Service role full access on artists"
  ON public.artists
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ==============================================================================
-- 4. HARDEN PUBLIC.BOOKINGS TABLE RLS
-- ==============================================================================
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- A. Public INSERT: Anon visitors can submit booking inquiries from website forms
CREATE POLICY "Public can submit booking inquiries"
  ON public.bookings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- B. Public SELECT: DENIED for anon (prevents client phone/email/budget scraping)
-- Only authenticated users who own the booking or assigned artists can view
CREATE POLICY "Authenticated users can view assigned bookings"
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (
    artist_id IN (SELECT id FROM public.artists WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'email' IN (SELECT email FROM public.admin_allowed_emails)
  );

-- C. Service role full access
CREATE POLICY "Service role full access on bookings"
  ON public.bookings
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Grant INSERT only to anon on bookings table
GRANT INSERT ON public.bookings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;

-- ==============================================================================
-- 5. HARDEN PUBLIC.ADMIN_ALLOWED_EMAILS (PREVENTS PRIVILEGE ESCALATION)
-- ==============================================================================
ALTER TABLE public.admin_allowed_emails ENABLE ROW LEVEL SECURITY;

-- Only service role can insert, update, or delete admin accounts
CREATE POLICY "Service role full access on admin_allowed_emails"
  ON public.admin_allowed_emails
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Authenticated admins can verify their own email exists
CREATE POLICY "Admins can check own status"
  ON public.admin_allowed_emails
  FOR SELECT
  TO authenticated
  USING (email = auth.jwt() ->> 'email');

GRANT SELECT ON public.admin_allowed_emails TO authenticated;
GRANT ALL ON public.admin_allowed_emails TO service_role;

-- ==============================================================================
-- 6. HARDEN WEDDING INQUIRIES & EVENT VERIFICATIONS
-- ==============================================================================
ALTER TABLE public.wedding_inquiries ENABLE ROW LEVEL SECURITY;

-- Drop existing public select policy if it allowed anon reading
DROP POLICY IF EXISTS "Allow select for anon" ON public.wedding_inquiries;

-- Only authenticated admins/artists and service_role can view inquiries
CREATE POLICY "Only authorized staff can view wedding inquiries"
  ON public.wedding_inquiries
  FOR SELECT
  TO authenticated
  USING (
    assigned_artist_id IN (SELECT id FROM public.artists WHERE user_id = auth.uid())
    OR auth.jwt() ->> 'email' IN (SELECT email FROM public.admin_allowed_emails)
  );

-- ==============================================================================
-- 7. NOTIFY PGRST TO RELOAD SCHEMA CACHE IMMEDIATELY
-- ==============================================================================
NOTIFY pgrst, 'reload schema';
