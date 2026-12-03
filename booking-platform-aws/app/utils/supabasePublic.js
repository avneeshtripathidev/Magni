import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

/**
 * Public Supabase client configured with `cache: 'no-store'` to disable
 * Next.js Data Cache / ISR Writes completely; public responses rely on
 * Vercel Edge CDN (`Vercel-CDN-Cache-Control`) headers in `next.config.js`.
 */
export const supabasePublic =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        global: {
          fetch: (url, options = {}) => {
            return fetch(url, {
              ...options,
              cache: 'no-store',
            });
          },
        },
      })
    : null;
