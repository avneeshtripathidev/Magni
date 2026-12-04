import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase/client';
import { calculateCompletion } from '../../../../lib/utils';
import {
  executeArtistWriteWithSlugRetry,
  generateUniqueArtistIdentityInDb,
} from '../../../../lib/utils/publicAliasGenerator';

const ARTIST_PROFILE_FIELDS =
  'id, user_id, artist_no, name, stage_name, public_alias, public_slug, public_code, alias, slug, phone_no, email, category, sub_category, genres, city, state, country, languages, bio, experience_years, rating, successful_bookings, price_min, price_max, cover_image_url, profile_image_url, gallery_images, video_url, cloudflare_video_url, youtube_links, audio_samples, instagram_url, youtube_url, spotify_url, website_url, submitted_pricing, performance_details, verification_documents, verification_status, rejection_reason, profile_completion, profile_submitted_at, verified_at, is_live, is_featured, created_at, updated_at';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const artistId = searchParams.get('artistId');

    if (!artistId) {
      return NextResponse.json(
        { success: false, error: 'Missing artistId parameter' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('artists')
      .select(ARTIST_PROFILE_FIELDS)
      .eq('id', artistId)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: error?.message || 'Artist not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { artistId, updates } = body;

    if (!artistId || !updates) {
      return NextResponse.json(
        { success: false, error: 'artistId and updates are required' },
        { status: 400 }
      );
    }

    const newCompletion = calculateCompletion(updates);
    const {
      public_slug: _ignoreSlug,
      public_code: _ignoreCode,
      public_alias: _ignoreAlias,
      slug: _ignoreLegacySlug,
      ...safeUpdates
    } = updates;

    const { data: existingRow } = await supabase
      .from('artists')
      .select('id, name, stage_name, public_slug, public_code, public_alias, slug')
      .eq('id', artistId)
      .maybeSingle();

    const identity = await generateUniqueArtistIdentityInDb(
      supabase,
      {
        stageName: safeUpdates.stage_name || existingRow?.stage_name,
        fullName: safeUpdates.name || existingRow?.name,
        preferredSlug: existingRow?.public_slug,
        preferredCode: existingRow?.public_code,
      },
      artistId
    );

    const payload: Record<string, any> = {
      ...safeUpdates,
      public_slug: existingRow?.public_slug || identity.public_slug,
      public_code: existingRow?.public_code || identity.public_code,
      public_alias: existingRow?.public_alias || identity.public_alias,
      alias: existingRow?.public_alias || identity.public_alias,
      slug: existingRow?.slug || identity.slug,
      profile_completion: newCompletion,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await executeArtistWriteWithSlugRetry(
      supabase,
      {
        stageName: safeUpdates.stage_name || existingRow?.stage_name,
        fullName: safeUpdates.name || existingRow?.name,
        excludeId: artistId,
      },
      payload,
      async (payloadToWrite) =>
        supabase.from('artists').update(payloadToWrite).eq('id', artistId).select(ARTIST_PROFILE_FIELDS).single()
    );

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
