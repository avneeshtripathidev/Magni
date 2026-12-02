import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

/**
 * Public Supabase client configured for Next.js App Router ISR routes.
 * Avoids `cache: 'no-store'` so `revalidate` pages never crash with
 * `app-static-to-dynamic-error` (HTTP 500) at runtime.
 */
export const supabasePublic = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: (url, options = {}) => {
      return fetch(url, {
        ...options,
        next: { revalidate: 86400 },
      });
    },
  },
});
