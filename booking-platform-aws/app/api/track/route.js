import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';

export const dynamic = 'force-dynamic';

let supabaseTrackSingleton = null;
function getTrackSupabase() {
  if (supabaseTrackSingleton) return supabaseTrackSingleton;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  supabaseTrackSingleton = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
  return supabaseTrackSingleton;
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const supabase = getTrackSupabase();

    let { data: bookings, error } = await supabase
      .from('bookings')
      .select('id, created_at, event_type, event_date, venue, status, artists(public_slug, public_code, public_alias, category)')
      .ilike('client_email', email.trim())
      .order('created_at', { ascending: false });

    if (error && (String(error.code || '') === '42703' || String(error.code || '') === '42501')) {
      const legacy = await supabase
        .from('bookings')
        .select('id, created_at, event_type, event_date, venue, status, artists(alias, category)')
        .ilike('client_email', email.trim())
        .order('created_at', { ascending: false });
      bookings = legacy.data;
      error = legacy.error;
    }

    if (error) {
      throw error;
    }

    const sanitizedBookings = (bookings || []).map((b) => {
      if (!b.artists) return b;
      const publicAlias = formatArtistDisplayName(b.artists);
      return {
        ...b,
        artists: {
          public_alias: publicAlias,
          public_slug: getCanonicalArtistSlug(b.artists),
          public_code: b.artists.public_code || null,
          category: b.artists.category || null,
        },
      };
    });

    return NextResponse.json({ success: true, bookings: sanitizedBookings });
  } catch (error) {
    console.error('Tracking API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
