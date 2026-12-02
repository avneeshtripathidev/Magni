import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  generateUniquePublicAliasInDb,
  sanitizePublicBio,
  slugifyPublicAlias,
} from '@/lib/utils/publicAliasGenerator';

export const dynamic = 'force-dynamic';

function getMainSupabase() {
  const mainUrl = process.env.MAIN_SUPABASE_URL || 'https://ecwaqfsjajeidhslybdi.supabase.co';
  const mainKey =
    process.env.MAIN_SUPABASE_SERVICE_ROLE_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjd2FxZnNqYWplaWRoc2x5YmRpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjE3ODUyNiwiZXhwIjoyMDkxNzU0NTI2fQ.Pcanl1WQDZgXXXbpKdEqnK5xBQSBqFdWnegdVo9bV9Q';
  return createClient(mainUrl, mainKey, { auth: { persistSession: false } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { artistId, makeLive, artist } = body;

    if (!artistId) {
      return NextResponse.json({ success: false, error: 'artistId is required' }, { status: 400 });
    }

    const mainClient = getMainSupabase();

    if (makeLive) {
      const art = artist || {};
      const cleanName = art.name || art.stage_name || art.alias || 'Performer';

      // Always assign a collision-safe anonymized `[3-Letter Monogram] Live` public alias
      const publicAlias = await generateUniquePublicAliasInDb(
        mainClient,
        cleanName,
        artistId,
        art.public_alias || art.alias
      );
      const anonymizedSlug = slugifyPublicAlias(publicAlias);
      const photoUrl = art.cover_image_url || art.profile_image_url || '';

      const minPrice = Number(art.price_min) || Number(art.submitted_pricing?.starting_price) || 15000;
      const maxPrice = Number(art.price_max) || minPrice * 2;

      const mainPayload: Record<string, any> = {
        id: artistId,
        name: cleanName,
        public_alias: publicAlias,
        alias: publicAlias,
        slug: anonymizedSlug,
        category: art.category || 'Performer',
        sub_category: art.sub_category || '',
        sub_categories: Array.isArray(art.genres) && art.genres.length > 0 ? art.genres : (art.sub_category ? [art.sub_category] : ['Live Music']),
        performing_language: Array.isArray(art.languages) && art.languages.length > 0 ? art.languages.join(', ') : (art.languages || 'Hindi, English'),
        languages: Array.isArray(art.languages) && art.languages.length > 0 ? art.languages : ['Hindi', 'English'],
        bio: sanitizePublicBio(art.bio, cleanName, publicAlias) || `${publicAlias} is a verified live performer available for bookings across weddings, concerts, and corporate galas.`,
        price_min: minPrice,
        price_max: maxPrice,
        price_range: `${minPrice}-${maxPrice}`,
        state: art.state || 'Delhi',
        city: art.city || 'Delhi',
        rating: Number(art.rating) || 4.9,
        successful_bookings: Number(art.successful_bookings) || 10,
        members_min: Number(art.members_min) || 1,
        members_max: Number(art.members_max) || 2,
        performance_duration: art.performance_duration || '60-90 mins',
        video_url: art.video_url || '',
        contact_person: art.contact_person || cleanName,
        phone_no: art.phone_no || '',
        phone_no_alt: art.phone_no_alt || '',
        email: art.email || null,
        is_live: true,
        is_featured: Boolean(art.is_featured),
        cover_image_url: photoUrl,
        updated_at: new Date().toISOString(),
      };

      let { data: upsertData, error: upsertErr } = await mainClient
        .from('artists')
        .upsert([mainPayload])
        .select()
        .single();

      // Pre-018 fallback: if Main DB hasn't added `public_alias` / `slug` columns yet, retry cleanly with anonymized `alias`
      if (upsertErr && (String(upsertErr.code || '') === '42703' || String(upsertErr.message || '').includes('public_alias') || String(upsertErr.message || '').includes('slug'))) {
        const { public_alias: _pa, slug: _sl, ...legacyPayload } = mainPayload;
        const retry = await mainClient
          .from('artists')
          .upsert([legacyPayload])
          .select()
          .single();
        upsertData = retry.data;
        upsertErr = retry.error;
      }

      if (upsertErr) {
        console.warn('Sync to Main DB artists table error:', upsertErr.message);
      }

      // Also ensure photo in main DB artist_images
      if (photoUrl) {
        try {
          const { data: existingImgs } = await mainClient
            .from('artist_images')
            .select('id')
            .eq('artist_id', artistId)
            .limit(1);

          if (!existingImgs || existingImgs.length === 0) {
            await mainClient.from('artist_images').insert([
              {
                artist_id: artistId,
                image_url: photoUrl,
                is_primary: true,
              },
            ]);
          }
        } catch (imgErr: any) {
          console.warn('Sync to Main DB artist_images error:', imgErr?.message);
        }
      }

      return NextResponse.json({
        success: true,
        is_live: true,
        public_alias: publicAlias,
        slug: anonymizedSlug,
        message: `Artist published live as ${publicAlias} on Magnevents!`,
        artist: upsertData || mainPayload,
      });
    } else {
      const { error: hideErr } = await mainClient
        .from('artists')
        .update({ is_live: false, updated_at: new Date().toISOString() })
        .eq('id', artistId);

      if (hideErr) {
        console.warn('Hide on Main DB artists table error:', hideErr.message);
      }

      return NextResponse.json({
        success: true,
        is_live: false,
        message: `Artist ${artistId} has been taken off live from Main Website booking platform.`,
      });
    }
  } catch (err: any) {
    console.error('sync-live route error:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Internal Server Error' }, { status: 500 });
  }
}
