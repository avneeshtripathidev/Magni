import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Only initialize if we have the keys, otherwise it fails at build time or when missing
const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const getCacheHeaders = {
  ...corsHeaders,
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
  'Vercel-CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
  'CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
};

export const dynamic = 'force-dynamic'; // Zero ISR writes; cached 24h via Vercel-CDN-Cache-Control

let memoryCache = { data: null, ts: 0 };
const MEMORY_TTL_MS = 30 * 60 * 1000;

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET() {
  const now = Date.now();
  if (memoryCache.data && (now - memoryCache.ts < MEMORY_TTL_MS)) {
    return NextResponse.json(memoryCache.data, { headers: getCacheHeaders });
  }

  const defaultSettings = { 
    isVisible: true,
    textDesktop: "🎉 Exclusive Offer: First-time users get a special discount on their booking!",
    textMobile: "🎉 Special Discount on First Booking!"
  };

  if (!supabase) {
    return NextResponse.json(defaultSettings, { headers: getCacheHeaders });
  }

  try {
    const { data, error } = await supabase
      .from('top_ad_settings')
      .select('id, is_visible, text_desktop, text_mobile')
      .eq('id', 1)
      .single();

    if (error || !data) {
      return NextResponse.json(defaultSettings, { headers: getCacheHeaders });
    }

    const payload = {
      isVisible: data.is_visible,
      textDesktop: data.text_desktop || defaultSettings.textDesktop,
      textMobile: data.text_mobile || defaultSettings.textMobile
    };
    memoryCache = { data: payload, ts: now };

    return NextResponse.json(payload, { headers: getCacheHeaders });
  } catch (err) {
    console.error('Error fetching top ad settings from Supabase:', err);
    return NextResponse.json(defaultSettings, { headers: getCacheHeaders });
  }
}

export async function POST(req) {
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    
    // First fetch current to merge
    const { data: current, error: fetchErr } = await supabase
      .from('top_ad_settings')
      .select('id')
      .eq('id', 1)
      .single();

    const updateData = {};
    if (body.hasOwnProperty('isVisible')) updateData.is_visible = !!body.isVisible;
    if (body.hasOwnProperty('textDesktop')) updateData.text_desktop = body.textDesktop;
    if (body.hasOwnProperty('textMobile')) updateData.text_mobile = body.textMobile;

    let result;
    if (fetchErr || !current) {
      // Row doesn't exist, insert it
      updateData.id = 1;
      // Provide defaults for missing
      if (!updateData.hasOwnProperty('is_visible')) updateData.is_visible = true;
      if (!updateData.hasOwnProperty('text_desktop')) updateData.text_desktop = "🎉 Exclusive Offer: First-time users get a special discount on their booking!";
      if (!updateData.hasOwnProperty('text_mobile')) updateData.text_mobile = "🎉 Special Discount on First Booking!";
      
      result = await supabase.from('top_ad_settings').insert([updateData]).select('id, is_visible, text_desktop, text_mobile').single();
    } else {
      // Update existing
      result = await supabase.from('top_ad_settings').update(updateData).eq('id', 1).select('id, is_visible, text_desktop, text_mobile').single();
    }

    if (result.error) throw result.error;

    memoryCache = { data: null, ts: 0 };

    return NextResponse.json({ 
      success: true, 
      isVisible: result.data.is_visible,
      textDesktop: result.data.text_desktop,
      textMobile: result.data.text_mobile
    }, { headers: corsHeaders });

  } catch (e) {
    console.error('Error updating top ad settings in Supabase:', e);
    return NextResponse.json({ error: e.message }, { status: 500, headers: corsHeaders });
  }
}
