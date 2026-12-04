import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
        return fetch(url, restOptions);
      }
      return fetch(url, { ...options, cache: 'no-store' });
    },
  },
});
