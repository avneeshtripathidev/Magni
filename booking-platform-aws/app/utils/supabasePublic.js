import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

/**
 * Public Supabase client configured with Next.js Data Cache (`next: { revalidate: 3600 }`)
 * for GET/HEAD public reads on AWS EC2 ISR routes, paired with `no-store` for mutations.
 */
export const supabasePublic =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: (url, options = {}) => {
            const method = (options?.method || 'GET').toUpperCase();
            if (method === 'GET' || method === 'HEAD') {
              const { cache: _ignoredCache, ...restOptions } = options;
              return fetch(url, {
                ...restOptions,
                next: {
                  ...(restOptions.next || {}),
                  revalidate: restOptions.next?.revalidate ?? 3600,
                  tags: restOptions.next?.tags ?? ['supabase-public'],
                },
              });
            }
            return fetch(url, {
              ...options,
              cache: 'no-store',
            });
          },
        },
      })
    : null;
