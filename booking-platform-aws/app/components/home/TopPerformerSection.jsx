"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import FadeSection from '@/app/components/common/FadeSection';
import Stars from '@/app/components/common/Stars';
import { formatINR } from '@helpers/formatters';
import { supabase } from '@database/connection/supabase';
import { getCanonicalArtistSlug } from '@/app/utils/nameFormatter';
import { runSafeArtistQuery, sanitizePublicArtistRow } from '@/app/utils/publicArtistQuery';

// Module-level & sessionStorage cache for instant re-render across navigations/reloads
let cachedArtistOfMonth = null;
const AOM_SESSION_KEY = 'magnevents_artist_of_month_v1';
const AOM_CACHE_TTL_MS = 10 * 60 * 1000;

function TopPerformerSection() {
  const [artist, setArtist] = useState(cachedArtistOfMonth);
  const [loading, setLoading] = useState(!cachedArtistOfMonth);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const check = () => setIsDesktop(window.innerWidth > 768);
      check();
      window.addEventListener('resize', check);
      return () => window.removeEventListener('resize', check);
    }
  }, []);

  useEffect(() => {
    if (cachedArtistOfMonth) {
      setArtist(cachedArtistOfMonth);
      setLoading(false);
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(AOM_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.artist && Date.now() - (parsed.ts || 0) < AOM_CACHE_TTL_MS) {
            cachedArtistOfMonth = parsed.artist;
            setArtist(parsed.artist);
            setLoading(false);
            return;
          }
        }
      } catch {}
    }

    const fetchArtistOfMonth = async () => {
      try {
        const { data, error } = await runSafeArtistQuery(supabase, (cols) =>
          supabase
            .from('artists')
            .select(cols)
            .eq('is_artist_of_month', true)
            .eq('is_live', true)
            .limit(1)
            .single()
        );

        let topArtist = data;

        if (error || !data) {
          const { data: fallbackData } = await runSafeArtistQuery(supabase, (cols) =>
            supabase
              .from('artists')
              .select(cols)
              .eq('is_live', true)
              .limit(1)
              .single()
          );

          if (fallbackData) {
            topArtist = fallbackData;
          } else {
            setArtist(null);
            return;
          }
        }

        if (topArtist) {
          const safe = sanitizePublicArtistRow(topArtist);
          let genres = [];
          if (safe.sub_categories && safe.sub_categories.length > 0) {
             genres = safe.sub_categories;
          } else if (safe.sub_category) {
             genres = safe.sub_category.split(',').map(g => g.trim().toUpperCase());
          }

          const parsedArtist = {
            name: safe.public_alias,
            public_alias: safe.public_alias,
            alias: safe.public_alias,
            image: safe.cover_image_url || safe.artist_images?.[0]?.image_url || '/placeholder.png',
            genres: genres,
            originalPrice: safe.original_price || safe.price_max || 0,
            exclusivePrice: safe.exclusive_price || safe.price_min || 0,
            rating: safe.rating || 0,
            bookings: safe.successful_bookings || 0,
            slug: getCanonicalArtistSlug(safe),
          };

          cachedArtistOfMonth = parsedArtist;
          if (typeof window !== 'undefined') {
            try {
              window.sessionStorage.setItem(AOM_SESSION_KEY, JSON.stringify({ artist: parsedArtist, ts: Date.now() }));
            } catch {}
          }
          setArtist(parsedArtist);
        }
      } catch (err) {
        console.error('Error fetching artist of the month:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchArtistOfMonth();
  }, []);

  if (!loading && !artist) {
    return null;
  }

  return (
    <FadeSection className="hp-shell hp-block">
      <div className="hp-section-head">
        <h2 className="hp-top-performer-title hp-display-title">
          Top Performer <span>of the Month</span>
        </h2>
      </div>
      <div className="hp-aom-card">
        {loading ? (
          <>
            <div className="hp-aom-img-wrap skeleton-pulse" style={{ background: 'rgba(255,255,255,0.05)', minHeight: '100%' }} suppressHydrationWarning></div>
            <div className="hp-aom-content" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
               <div className="skeleton-pulse" style={{ height: '12px', width: '30%', background: 'rgba(255,255,255,0.05)', marginBottom: '12px', borderRadius: '4px' }}></div>
               <div className="skeleton-pulse" style={{ height: '32px', width: '50%', background: 'rgba(255,255,255,0.05)', marginBottom: '20px', borderRadius: '6px' }}></div>
               <div className="hp-aom-stats-grid">
                 <div className="skeleton-pulse" style={{ height: '40px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '10px' }}></div>
                 <div className="skeleton-pulse" style={{ height: '40px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '10px' }}></div>
                 <div className="skeleton-pulse" style={{ height: '40px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '10px' }}></div>
                 <div className="skeleton-pulse" style={{ height: '40px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '10px' }}></div>
               </div>
               <div style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
                 <div className="skeleton-pulse" style={{ height: '42px', flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}></div>
                 <div className="skeleton-pulse" style={{ height: '42px', flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}></div>
               </div>
            </div>
          </>
        ) : (
          <>
            <div className="hp-aom-img-wrap">
              <img
                src={typeof artist.image === "object" ? artist.image?.src : artist.image}
                alt={artist.name}
                loading="lazy"
                decoding="async"
                style={{ objectFit: 'cover', objectPosition: 'center', width: '100%', height: '100%', zIndex: 2 }}  
              />
              <div className="hp-aom-badge" style={{ zIndex: 10 }}>
                <span className="hp-aom-badge-icon">🏆</span>
                Artist of the Month
              </div>
            </div>
            <div className="hp-aom-content">
              <p className="hp-aom-genres">{(artist.genres || []).join(', ')}</p>
              <h3 className="hp-aom-name">{artist.name}</h3>

              <div className="hp-aom-stats-grid">
                <div className="hp-aom-stat-row">
                  <span>Original Price</span>
                  <strong>Rs {formatINR(artist.originalPrice)}</strong>
                </div>
                <div className="hp-aom-stat-row is-exclusive">
                  <span>Exclusive Price</span>
                  <strong>Rs {formatINR(artist.exclusivePrice)}</strong>
                </div>
                <div className="hp-aom-stat-row">
                  <span>Star Rating</span>
                  <div className="hp-aom-rating">
                    <Stars count={Math.round(Number(artist.rating))} />
                    <strong>{artist.rating}/5</strong>
                  </div>
                </div>
                {artist.bookings > 0 && (
                  <div className="hp-aom-stat-row">
                    <span>Total Bookings</span>
                    <strong>{artist.bookings}</strong>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '14px', marginTop: '4px' }}>
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('open-contact-modal', {
                    detail: { type: 'booking', artist: artist }
                  }))}
                  className="hp-btn hp-aom-btn"
                  style={{ flex: 1, whiteSpace: 'nowrap', padding: '12px 14px' }}
                >
                  Book Now
                </button>
                <Link href={`/artist/${getCanonicalArtistSlug(artist)}`} prefetch={false} target={isDesktop ? "_blank" : undefined} rel={isDesktop ? "noopener noreferrer" : undefined} style={{ flex: 1, textDecoration: 'none', display: 'flex' }}>
                  <button
                    className="hp-btn hp-aom-profile-btn"
                    style={{ 
                      flex: 1, 
                      whiteSpace: 'nowrap', 
                      padding: '12px 14px' 
                    }}
                  >
                    View Profile
                  </button>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </FadeSection>
  );
}

export default React.memo(TopPerformerSection);
