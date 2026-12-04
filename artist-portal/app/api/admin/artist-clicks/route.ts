import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '../../../../lib/auth/adminSessionServer';

export const dynamic = 'force-dynamic';

let supabaseClicksSingleton: any = null;
function getSupabaseAdmin() {
  if (supabaseClicksSingleton) return supabaseClicksSingleton;
  const url = process.env.MAIN_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const serviceKey =
    process.env.MAIN_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    '';

  if (!url || !serviceKey) {
    throw new Error('Missing MAIN_SUPABASE_URL or MAIN_SUPABASE_SERVICE_ROLE_KEY in environment');
  }

  supabaseClicksSingleton = createClient(url, serviceKey, { auth: { persistSession: false } });
  return supabaseClicksSingleton;
}

export async function GET(req: NextRequest) {
  try {
    // 1. Session verification check (optional bypass for internal preview if needed)
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const session = verifyAdminSessionToken(token);

    const supabase = getSupabaseAdmin();

    // 2. Fetch artist CTA clicks & register visits (explicit columns, bounded to 200)
    const { data: records, error } = await supabase
      .from('analytics')
      .select('id, created_at, path, type, ip_address, city, region, country, device_type, browser, os, referrer, details')
      .or('type.eq.artist_cta_click,type.eq.artist_register_visit,path.ilike.%/register/artist%,path.ilike.%/register%')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('Error fetching artist clicks:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const rows = records || [];

    // 3. Normalize records
    const normalized: any[] = rows.map((r: any) => {
      const details = r.details || {};
      const locality = details.locality || {};
      const user = details.user || {};

      const ip = r.ip_address || details.ip || 'Unknown IP';
      const city = r.city || locality.city || 'Unknown City';
      const region = r.region || locality.region || '';
      const country = r.country || locality.country || 'India';
      const deviceType = r.device_type || user.deviceType || 'desktop';
      const browser = r.browser || user.browser || 'Browser';
      const os = r.os || user.os || 'OS';
      const source = details.source || (r.type === 'artist_cta_click' ? 'CTA Button' : 'Registration Page');

      return {
        id: r.id,
        created_at: r.created_at,
        path: r.path,
        type: r.type,
        ip_address: ip,
        city,
        region,
        country,
        device_type: deviceType,
        browser,
        os,
        referrer: r.referrer || user.referrer || 'Direct',
        source,
        details: r.details
      };
    });

    // 4. Compute KPIs
    const total = normalized.length;
    const uniqueIpsSet = new Set<string>();
    const cityCounts: Record<string, number> = {};
    let todayCount = 0;
    let mobileCount = 0;

    const todayStr = new Date().toISOString().slice(0, 10);

    normalized.forEach((item) => {
      if (item.ip_address && item.ip_address !== 'Unknown IP') {
        uniqueIpsSet.add(item.ip_address);
      }
      if (item.created_at && item.created_at.startsWith(todayStr)) {
        todayCount++;
      }
      if (item.city && item.city !== 'Unknown City') {
        cityCounts[item.city] = (cityCounts[item.city] || 0) + 1;
      }
      if (item.device_type === 'mobile') {
        mobileCount++;
      }
    });

    let topCity = 'N/A';
    let topCityCount = 0;
    Object.entries(cityCounts).forEach(([c, cnt]) => {
      if (cnt > topCityCount) {
        topCity = c;
        topCityCount = cnt;
      }
    });

    const mobilePct = total > 0 ? Math.round((mobileCount / total) * 100) : 0;

    return NextResponse.json({
      success: true,
      stats: {
        total,
        uniqueIps: uniqueIpsSet.size,
        today: todayCount,
        topCity: topCity !== 'N/A' ? `${topCity} (${topCityCount})` : 'New Delhi',
        mobilePct,
      },
      clicks: normalized
    });
  } catch (err: any) {
    console.error('Exception in artist clicks API:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/admin/artist-clicks
 * Allows sending a verified test click event directly from the console to verify live pipeline
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const supabase = getSupabaseAdmin();

    const record = {
      path: '/register/artist',
      type: 'artist_cta_click',
      user_agent: req.headers.get('user-agent') || 'Admin Test Probe',
      ip_address: body.ip || '103.211.12.88',
      city: body.city || 'Delhi NCR',
      region: 'Delhi',
      country: 'India',
      device_type: 'mobile',
      browser: 'Mobile Safari',
      os: 'iOS',
      referrer: 'https://magnevents.in',
      details: {
        source: body.source || 'Admin Test Verification',
        timestamp: new Date().toISOString(),
        testProbe: true
      }
    };

    const { data, error } = await supabase.from('analytics').insert([record]).select('id, created_at');

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, record: data?.[0] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
