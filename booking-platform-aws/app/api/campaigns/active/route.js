import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
  'Vercel-CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
  'CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
};

let supabaseSingleton = null;
function getSupabase() {
  if (supabaseSingleton) return supabaseSingleton;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseKey) return null;
  supabaseSingleton = createClient(supabaseUrl, supabaseKey);
  return supabaseSingleton;
}

let activeCampaignsCache = { data: null, ts: 0 };
const MEMORY_TTL_MS = 5 * 60 * 1000;

// Built-in resilient fallback campaigns ensuring zero downtime
const DEFAULT_CAMPAIGNS = [
  {
    id: 'diwali-special-2026',
    campaign_name: 'First Booking Welcome Offer',
    campaign_slug: 'first-user-welcome',
    headline: 'Your Dream Event Starts Here!',
    subheading: 'Book your event now and unlock 30% to 70% off with exclusive first-time booking benefits.',
    offer_badge: 'FIRST BOOKING WELCOME OFFER',
    offer_title: 'Lock Your Event Booking at Just ₹2,499',
    offer_description: 'Special First Booking Benefits: 100% Artist Arrival Guarantee, Complimentary Soundcheck Pass & Zero Broker Commission.',
    advance_amount: 2499.00,
    original_price: 10000.00,
    discount_text: 'EXCLUSIVE FIRST-TIME BOOKING DEAL',
    cta_text: 'Unlock My Offer & Lock Date',
    secondary_cta_text: 'Explore Event Packages',
    terms: [
      'Advance payment locks your event date & artist category instantly.',
      'Advance amount is 100% adjusted against the final event booking quote.',
      'Free date rescheduling up to 7 days prior to the event.',
      'Full refund if requested artist availability cannot be confirmed.'
    ],
    applicable_categories: ['Wedding', 'Engagement', 'Birthday', 'Corporate Event', 'Anniversary', 'Private Party', 'Other'],
    target_locations: ['All'],
    target_traffic_source: 'google_ads',
    associated_utm_campaign: 'all',
    is_active: true
  },
  {
    id: 'wedding-season-2026',
    campaign_name: 'Wedding Season Offer',
    campaign_slug: 'wedding-season',
    headline: 'Make Your Wedding Unforgettable!',
    subheading: 'Reserve verified singers, live bands & DJs with zero broker markup.',
    offer_badge: 'WEDDING SPECIAL',
    offer_title: 'Lock Your Wedding Artist at Just ₹2,999',
    offer_description: 'Exclusive Wedding Season Package: Guaranteed arrival, backup artist priority, and personal concierge.',
    advance_amount: 2999.00,
    original_price: 15000.00,
    discount_text: 'Flat 50% OFF Artist Coordination Fee',
    cta_text: 'Lock My Wedding Date',
    secondary_cta_text: 'Explore Wedding Artists',
    terms: [
      'Valid across all wedding ceremonies (Sangeet, Cocktail, Reception).',
      '100% advance amount credited towards final artist payment.',
      'Priority backup artist guarantee included at zero extra cost.',
      'Full transparent refund policy.'
    ],
    applicable_categories: ['Wedding', 'Engagement', 'Anniversary'],
    target_locations: ['All'],
    target_traffic_source: 'google_ads',
    associated_utm_campaign: 'wedding',
    is_active: false
  },
  {
    id: 'google-ads-default',
    campaign_name: 'Special Google Ads Offer',
    campaign_slug: 'google-ads-default',
    headline: 'Your Dream Event Starts Here!',
    subheading: 'Exclusive promotional booking incentives for our Google visitors.',
    offer_badge: 'GOOGLE SPECIAL OFFER',
    offer_title: 'Lock Your Event Booking at Just ₹2,000',
    offer_description: 'Book verified live artists directly with transparent pricing and zero middlemen markups.',
    advance_amount: 2000.00,
    original_price: 8000.00,
    discount_text: 'Save Up to 60% with Instant Date Lock',
    cta_text: 'Unlock My Offer Now',
    secondary_cta_text: 'Explore Event Packages',
    terms: [
      'Advance payment locks your date instantly.',
      '100% of advance adjusted in final invoice.',
      'Zero broker commissions guaranteed.',
      'Full refund if date cannot be confirmed.'
    ],
    applicable_categories: ['Wedding', 'Engagement', 'Birthday', 'Corporate Event', 'Anniversary', 'Private Party', 'Other'],
    target_locations: ['All'],
    target_traffic_source: 'google_ads',
    associated_utm_campaign: 'all',
    is_active: false
  }
];

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const utmCampaign = (searchParams.get('utm_campaign') || '').toLowerCase();
    const city = (searchParams.get('city') || '').toLowerCase();
    const slug = searchParams.get('slug');

    let allActive = null;
    const now = Date.now();
    if (activeCampaignsCache.data && (now - activeCampaignsCache.ts < MEMORY_TTL_MS)) {
      allActive = activeCampaignsCache.data;
    } else {
      const supabase = getSupabase();
      if (supabase) {
        try {
          const res = await supabase
            .from('campaign_offers')
            .select('id, campaign_name, campaign_slug, headline, subheading, offer_badge, offer_title, offer_description, advance_amount, original_price, discount_text, cta_text, secondary_cta_text, terms, applicable_categories, target_locations, target_traffic_source, associated_utm_campaign, is_active, start_date, end_date')
            .eq('is_active', true)
            .limit(50);

          if (!res.error && res.data && res.data.length > 0) {
            allActive = res.data;
            activeCampaignsCache = { data: allActive, ts: now };
          }
        } catch (dbErr) {
          console.warn('[CampaignAPI] DB query note:', dbErr.message);
        }
      }
    }

    const data = slug && Array.isArray(allActive)
      ? allActive.filter((c) => c.campaign_slug === slug)
      : allActive;

    if (data && data.length > 0) {
      // If utm_campaign provided, try finding matching campaign
      if (utmCampaign) {
        const matched = data.find(c => 
          c.associated_utm_campaign && 
          c.associated_utm_campaign.toLowerCase() !== 'all' &&
          utmCampaign.includes(c.associated_utm_campaign.toLowerCase())
        );
        if (matched) {
          return NextResponse.json({ success: true, campaign: matched, source: 'database_matched' }, { headers: CACHE_HEADERS });
        }
      }

      // Return the first active campaign
      return NextResponse.json({ success: true, campaign: data[0], source: 'database' }, { headers: CACHE_HEADERS });
    }

    // Fallback to in-memory active default campaign
    let selected = DEFAULT_CAMPAIGNS[0];
    if (utmCampaign.includes('wedding')) {
      selected = DEFAULT_CAMPAIGNS[1] || selected;
    }

    return NextResponse.json({
      success: true,
      campaign: selected,
      source: 'fallback_default'
    }, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error('[CampaignAPI] Error:', error);
    return NextResponse.json({
      success: true,
      campaign: DEFAULT_CAMPAIGNS[0],
      source: 'emergency_fallback'
    }, { headers: CACHE_HEADERS });
  }
}

