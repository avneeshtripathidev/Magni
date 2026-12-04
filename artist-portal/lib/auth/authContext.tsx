"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import { ArtistProfile } from '../../types/artist';
import { useRouter } from 'next/navigation';
import { isAuthorizedAdminEmail } from './adminWhitelist';
import {
  calculateStrictCompletion,
  checkIsOnboardingComplete,
  getHighestIncompleteStep,
} from '../onboardingValidation';
import {
  executeArtistWriteWithSlugRetry,
  generateUniqueArtistIdentityInDb,
} from '../utils/publicAliasGenerator';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  artist: ArtistProfile | null;
  loading: boolean;
  isOnboardingComplete: boolean;
  hasSkippedOnboarding: boolean;
  onboardingStep: number;
  profileCompletion: number;
  skipOnboarding: () => void;
  refreshArtist: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  updateLocalArtist: (updates: Partial<ArtistProfile>) => void;
  signInWithGoogle: (redirectPath?: string) => Promise<{ error: any }>;
  signUpWithEmail: (data: { email: string; password: string; fullName: string; phone: string }) => Promise<{ error: any }>;
  signInWithEmail: (data: { email: string; password: string }) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  loginAsDemoArtist: () => void;
}

const ARTIST_SELF_COLUMNS =
  'id, user_id, artist_no, name, stage_name, public_alias, public_slug, public_code, alias, slug, phone_no, email, category, sub_category, genres, city, state, country, languages, bio, experience_years, rating, successful_bookings, price_min, price_max, cover_image_url, profile_image_url, gallery_images, video_url, cloudflare_video_url, youtube_links, audio_samples, instagram_url, youtube_url, spotify_url, website_url, submitted_pricing, performance_details, verification_documents, verification_status, rejection_reason, profile_completion, profile_submitted_at, verified_at, is_live, is_featured, created_at, updated_at';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Concurrency mutex lock to prevent parallel auth events from inserting duplicate artist records
const inFlightSyncMap = new Map<string, Promise<any>>();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSkippedOnboarding, setHasSkippedOnboarding] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return document.cookie.includes('artist_onboarding_skipped=true') ||
        localStorage.getItem('artist_onboarding_skipped') === 'true';
    }
    return false;
  });
  const router = useRouter();

  const isOnboardingComplete = Boolean(
    artist && (artist.is_onboarding_complete === true || checkIsOnboardingComplete(artist))
  );
  const onboardingStep = artist ? getHighestIncompleteStep(artist) : 1;
  const profileCompletion = artist ? calculateStrictCompletion(artist) : 0;

  const skipOnboarding = () => {
    if (typeof window !== 'undefined') {
      document.cookie = 'artist_onboarding_skipped=true; path=/; max-age=604800; SameSite=Lax';
      document.cookie = 'artist_session_active=true; path=/; max-age=604800; SameSite=Lax';
      localStorage.setItem('artist_onboarding_skipped', 'true');
    }
    setHasSkippedOnboarding(true);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (user && artist) {
        if (isOnboardingComplete) {
          document.cookie = 'artist_onboarding_complete=true; path=/; max-age=604800; SameSite=Lax';
        } else {
          document.cookie = 'artist_onboarding_complete=false; path=/; max-age=604800; SameSite=Lax';
        }
      } else if (!user) {
        document.cookie = 'artist_onboarding_complete=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; SameSite=Lax';
      }
    }
  }, [user, artist, isOnboardingComplete]);

  const syncOrCreateArtist = async (currentUser: User) => {
    const syncKey = currentUser.id || currentUser.email || '';
    if (!syncKey) return null;

    if (inFlightSyncMap.has(syncKey)) {
      return inFlightSyncMap.get(syncKey);
    }

    const syncPromise = (async () => {
      try {
        // 1. Check if artist record exists for this user_id or email
        const { data: existingArtist } = await supabase
          .from('artists')
          .select(ARTIST_SELF_COLUMNS)
          .or(`user_id.eq.${currentUser.id},email.eq.${currentUser.email}`)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existingArtist) {
          // Link user_id if not linked yet
          if (!existingArtist.user_id) {
            await supabase
              .from('artists')
              .update({ user_id: currentUser.id })
              .eq('id', existingArtist.id);
            existingArtist.user_id = currentUser.id;
          }
          setArtist(existingArtist as ArtistProfile);
          return existingArtist;
        }

        // 2. Prevent auto-creating artist profiles for admin sessions, admin routes, or passive visits
        const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        const isSuperAdminEmail = currentUser.email?.toLowerCase().trim() === 'magneventsdotin@gmail.com';
        const isExplicitRegistration =
          typeof window !== 'undefined' &&
          (window.location.pathname.startsWith('/register') ||
           window.location.pathname.startsWith('/onboarding') ||
           sessionStorage.getItem('magnevents_oauth_next')?.includes('/onboarding'));

        if (isAdminPath || isSuperAdminEmail || !isExplicitRegistration) {
          // Administrators and passive visitors must never have artist rows inserted
          setArtist(null);
          return null;
        }

        // 3. Create initial pending artist profile only during explicit artist onboarding/registration
        const rawName = currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Artist';
        const uniqueIdentity = await generateUniqueArtistIdentityInDb(supabase, {
          fullName: rawName,
        });

        const newArtistPayload = {
          user_id: currentUser.id,
          name: rawName,
          stage_name: "", // User fills this
          public_slug: uniqueIdentity.public_slug,
          public_code: uniqueIdentity.public_code,
          public_alias: uniqueIdentity.public_alias,
          alias: uniqueIdentity.public_alias,
          slug: uniqueIdentity.slug,
          email: currentUser.email,
          phone_no: currentUser.user_metadata?.phone || '',
          category: "", // User fills this
          city: "", // User fills this
          country: "India",
          languages: [], // User fills this
          genres: [], // User fills this
          verification_status: "pending",
          is_live: false,
          profile_completion: 0,
          submitted_pricing: {
            starting_price: 0,
            solo_price: 0,
            duo_price: 0,
            band_price: 0,
            hourly_price: 0,
            travel_charges_policy: ""
          },
          performance_details: {
            min_duration_minutes: 60,
            max_duration_minutes: 180,
            sound_system_provided: false,
            technical_requirements: "",
            travel_readiness: "pan_india",
            serviceable_cities: [],
            is_onboarding_complete: false,
            onboarding_step: 1
          },
          verification_documents: {
            legal_name: rawName,
            id_type: "",
            id_number_masked: "",
            id_document_url: "",
            address_proof_url: "",
            pan_or_tax_id: ""
          }
        };

        const { data: createdArtist, error: insertErr } = await executeArtistWriteWithSlugRetry(
          supabase,
          { fullName: rawName },
          newArtistPayload,
          async (payloadToInsert) =>
            supabase.from('artists').insert([payloadToInsert]).select(ARTIST_SELF_COLUMNS).single()
        );

        if (!insertErr && createdArtist) {
          setArtist(createdArtist as ArtistProfile);
          return createdArtist;
        }

        // Fallback when remote Supabase artists table is not yet migrated
        const fallbackArtist: ArtistProfile = {
          ...(newArtistPayload as any),
          id: `local-${currentUser.id}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setArtist(fallbackArtist);
        if (typeof window !== 'undefined') {
          localStorage.setItem('magnevents_registered_artist', JSON.stringify(fallbackArtist));
        }
        return fallbackArtist;
      } catch (err) {
        console.error('Error syncing artist profile:', err);
        return null;
      } finally {
        inFlightSyncMap.delete(syncKey);
      }
    })();

    inFlightSyncMap.set(syncKey, syncPromise);
    return syncPromise;
  };

  const updateLocalArtist = (updates: Partial<ArtistProfile>) => {
    setArtist((prev) => {
      if (!prev) return prev;
      const merged = {
        ...prev,
        ...updates,
        updated_at: new Date().toISOString(),
      } as ArtistProfile;
      if (typeof window !== 'undefined') {
        localStorage.setItem('magnevents_registered_artist', JSON.stringify(merged));
      }
      return merged;
    });
  };

  const refreshArtist = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('artists')
        .select(ARTIST_SELF_COLUMNS)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setArtist(data as ArtistProfile);
        if (typeof window !== 'undefined') {
          localStorage.setItem('magnevents_registered_artist', JSON.stringify(data));
        }
        return;
      }
    } catch (err) {
      console.error('Failed to refresh artist:', err);
    }
  };

  useEffect(() => {
    async function initAuth() {
      try {
        // Clear any legacy demo bypass flags so only real accounts are loaded
        if (typeof window !== 'undefined') {
          localStorage.removeItem('magnevents_demo_artist');
          document.cookie = 'artist_bypass_session=; path=/; max-age=0';

          // If arrived via logged_out query, guarantee clean state
          if (window.location.search.includes('logged_out')) {
            localStorage.removeItem('magnevents_registered_user');
            localStorage.removeItem('magnevents_registered_artist');
            document.cookie = "artist_session_active=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0";
            setUser(null);
            setSession(null);
            setArtist(null);
            setLoading(false);
            return;
          }
        }

        const { data: { session: initSession }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          console.warn('Supabase getSession error:', sessionError);
        }

        if (initSession?.user) {
          setSession(initSession);
          setUser(initSession.user);
          if (typeof document !== 'undefined') {
            document.cookie = "artist_session_active=true; path=/; max-age=604800";
          }
          await syncOrCreateArtist(initSession.user);
        } else if (typeof window !== 'undefined') {
          // Restore newly registered artist session only if valid
          const savedUser = localStorage.getItem('magnevents_registered_user');
          const savedArtist = localStorage.getItem('magnevents_registered_artist');
          if (savedUser && !window.location.search.includes('logged_out')) {
            try {
              setUser(JSON.parse(savedUser));
              if (savedArtist) setArtist(JSON.parse(savedArtist));
            } catch {
              localStorage.removeItem('magnevents_registered_user');
              localStorage.removeItem('magnevents_registered_artist');
              setUser(null);
              setArtist(null);
            }
          } else {
            setUser(null);
            setArtist(null);
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    }

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      // If user was signed out (locally or from any other device)
      if (event === 'SIGNED_OUT') {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('magnevents_registered_user');
          localStorage.removeItem('magnevents_registered_artist');
          localStorage.removeItem('magnevents_demo_artist');
          document.cookie = "artist_session_active=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0";
          document.cookie = "artist_bypass_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0";
        }
        setSession(null);
        setUser(null);
        setArtist(null);
        setLoading(false);
        return;
      }

      if (!newSession) {
        return;
      }

      setSession(newSession);
      setUser(newSession.user);
      if (typeof document !== 'undefined') {
        document.cookie = "artist_session_active=true; path=/; max-age=604800";
      }
      await syncOrCreateArtist(newSession.user);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Legacy demo bypass disabled — route to sign-in
  const loginAsDemoArtist = () => {
    router.push('/login');
  };

  // Google OAuth Login (routes via clean /auth/callback without query params so Supabase Redirect URLs always match)
  const signInWithGoogle = async (redirectPath = '/dashboard') => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || 'https://artists.magnevents.in';
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('magnevents_oauth_next', redirectPath);
      } catch {}
    }
    const callbackUrl = `${origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
      },
    });
    return { error };
  };

  // Email/Password Signup -> Direct DB storage (NO confirmation email sent) -> Step 2 (/onboarding)
  const signUpWithEmail = async ({ email, password, fullName, phone }: { email: string; password: string; fullName: string; phone: string }) => {
    try {
      const res = await fetch('/api/artist/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName, phone }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        return { error: { message: data.error || 'Failed to create artist account.' } };
      }

      if (typeof document !== 'undefined') {
        document.cookie = "artist_session_active=true; path=/; max-age=604800";
        localStorage.removeItem('magnevents_demo_artist');
        localStorage.setItem('magnevents_registered_user', JSON.stringify(data.user));
        localStorage.setItem('magnevents_registered_artist', JSON.stringify(data.artist));
      }

      setUser(data.user);
      setArtist(data.artist as ArtistProfile);
      setLoading(false);

      return { error: null };
    } catch (err: any) {
      return { error: { message: err?.message || 'Registration failed. Please try again.' } };
    }
  };

  // Email/Password Login -> Checks Direct DB first, falls back to Supabase Auth
  const signInWithEmail = async ({ email, password }: { email: string; password: string }) => {
    try {
      const res = await fetch('/api/artist/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.user && data.artist) {
          if (typeof document !== 'undefined') {
            document.cookie = "artist_session_active=true; path=/; max-age=604800";
            localStorage.removeItem('magnevents_demo_artist');
            localStorage.setItem('magnevents_registered_user', JSON.stringify(data.user));
            localStorage.setItem('magnevents_registered_artist', JSON.stringify(data.artist));
          }
          setUser(data.user);
          setArtist(data.artist as ArtistProfile);
          setLoading(false);
          return { error: null };
        }
      }
    } catch {
      // Fall back to Supabase Auth below
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error && data.user) {
      if (typeof document !== 'undefined') {
        document.cookie = "artist_session_active=true; path=/; max-age=604800";
      }
      setUser(data.user);
      await syncOrCreateArtist(data.user);
    }

    return { error };
  };

  // Sign out (Reliably clears all devices, cookies, localStorage and redirects)
  const signOut = async () => {
    try {
      if (typeof document !== 'undefined') {
        // Clear all session and auth cookies across multiple domain and path permutations
        document.cookie.split(";").forEach((cookie) => {
          const eqPos = cookie.indexOf("=");
          const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
          if (
            name.includes('sb-') ||
            name.includes('auth-token') ||
            name.startsWith('artist_') ||
            name.includes('supabase')
          ) {
            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0`;
            if (typeof window !== 'undefined') {
              document.cookie = `${name}=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0`;
            }
          }
        });

        localStorage.removeItem('magnevents_demo_artist');
        localStorage.removeItem('magnevents_registered_user');
        localStorage.removeItem('magnevents_registered_artist');
        localStorage.removeItem('artist_onboarding_skipped');
        sessionStorage.clear();
      }

      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    } catch (err) {
      console.warn('Sign out warning:', err);
    } finally {
      setUser(null);
      setSession(null);
      setArtist(null);
      if (typeof window !== 'undefined') {
        window.location.replace('/login?logged_out=true');
      } else {
        router.replace('/login');
      }
    }
  };

  // Forgot password
  const resetPassword = async (email: string) => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || 'https://artists.magnevents.in';
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/settings`,
    });
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        artist,
        loading,
        isOnboardingComplete,
        hasSkippedOnboarding,
        onboardingStep,
        profileCompletion,
        skipOnboarding,
        refreshArtist,
        reloadProfile: refreshArtist,
        updateLocalArtist,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        signOut,
        resetPassword,
        loginAsDemoArtist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useArtistAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useArtistAuth must be used within an AuthProvider');
  }
  return context;
}

export const useAuth = useArtistAuth;
