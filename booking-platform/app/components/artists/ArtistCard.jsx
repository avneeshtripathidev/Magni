"use client";

import React, { useState, useEffect, forwardRef, memo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import TiltCard from '@/app/components/common/TiltCard'
import Stars from '@/app/components/common/Stars'
import ImageWithLoader from '@/app/components/common/ImageWithLoader'
import ArtistAvailabilityModal from '@/app/components/artists/ArtistAvailabilityModal'
import ArtistBookingQuickModal from '@/app/components/artists/ArtistBookingQuickModal'
import { formatArtistDisplayName } from '@/app/utils/nameFormatter'
import '@/app/styles/pages/Artists.css'

function parseJsonArray(val, fallbackStr) {
  if (Array.isArray(val)) return val.filter(Boolean);
  try {
    if (typeof val === 'string') {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    }
  } catch (e) {
    // ignore
  }
  if (typeof fallbackStr === 'string' && fallbackStr.trim() !== '') {
    return fallbackStr.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
}

const ArtistCard = forwardRef(({ artist, cityName = 'All Cities', onBook }, ref) => {
  if (!artist || typeof artist !== 'object') return null;
  const [imageError, setImageError] = useState(false)
  const [showAvailability, setShowAvailability] = useState(false)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const checkDesktop = () => setIsDesktop(window.innerWidth > 768);
      checkDesktop();
      window.addEventListener('resize', checkDesktop);
      return () => window.removeEventListener('resize', checkDesktop);
    }
  }, []);

  const bookings = Number(artist.successful_bookings) || 0;
  const subCats = parseJsonArray(artist.subCategory, artist.subCategory);
  const langs = parseJsonArray(artist.languages, artist.languages);
  const mainCat = artist.category ? artist.category.split(',').map(s => s.trim()) : [];
  
  let allTags = [...new Set([...mainCat, ...subCats, ...langs])].filter(Boolean);
  if (allTags.length === 0) allTags = ['Performer'];

  const location = [artist.city, artist.state].filter(Boolean).join(', ') || 'Jaipur'
  const rating = artist.rating !== undefined && artist.rating !== null ? Number(artist.rating).toFixed(1) : '0.0'
  const displayName = formatArtistDisplayName(artist.name, artist.stage_name || artist.alias)
  
  const imgSrc = (!artist.img || imageError) 
    ? 'https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev/assets/lux-singer-session.webp'
    : artist.img

  const rawBase = (artist.slug || artist.stage_name || artist.alias || artist.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  const artistSlug = encodeURIComponent(
    artist.artist_no && !rawBase.endsWith(String(artist.artist_no))
      ? `${rawBase}-${artist.artist_no}`
      : rawBase
  );

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.3 }}
      style={{ display: 'flex', width: '100%', height: '100%', position: 'relative' }}
    >
      <div 
        onClick={() => setShowBookingModal(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setShowBookingModal(true);
          }
        }}
        style={{ textDecoration: 'none', display: 'flex', width: '100%', height: '100%', cursor: 'pointer', textAlign: 'left' }}
        aria-label={`Check availability and rates for ${displayName}`}
      >
        <TiltCard className="modern-artist-card">
          {/* Quick Profile Direct Link Badge */}
          <Link
            href={`/artist/${artistSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="modern-profile-shortcut"
            title={`View ${displayName}'s full profile & showreels`}
          >
            <span>Profile ↗</span>
          </Link>

          <div className="modern-img-wrap relative">
            <ImageWithLoader
              src={typeof imgSrc === "object" ? imgSrc?.src : imgSrc}
              alt={displayName}
              style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }}
              onError={() => setImageError(true)}
            />
            <div className="modern-overlay-gradient"></div>
          </div>
          <div className="modern-info-overlay">
            <h3 className="modern-artist-name">{displayName}</h3>

            <div className="modern-badges-container">
              {allTags.slice(0, 3).map((tag, idx) => (
                <span key={`tag-${idx}`} className="modern-tag-pill">{tag}</span>
              ))}
              {allTags.length > 3 && <span className="modern-tag-pill">+{allTags.length - 3}</span>}
            </div>
            
            <div className="modern-location-row">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="modern-location-icon">
                <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
              </svg>
              <span className="modern-location-text">{location}</span>
            </div>

            <div className="modern-footer-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div className="modern-rating-box">
                <Stars count={Math.round(Number(rating))} />
                <span className="modern-rating-val">{rating}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowBookingModal(true);
                }}
                className="modern-calendar-quick-btn"
                style={{
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#6ee7b7',
                  padding: '3px 8px',
                  borderRadius: '100px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
                title="Check live free dates and quotes"
              >
                <span>📅 Free Dates</span>
              </button>
            </div>
            {bookings > 0 && (
              <div className="modern-booking-badge" style={{ marginTop: '6px' }}>
                <div className="modern-booking-icon-wrap">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <span>{bookings} Successful Bookings</span>
              </div>
            )}
          </div>
        </TiltCard>
      </div>

      {/* Unique Mobile & WhatsApp Booking Inquiry Modal */}
      {showBookingModal && (
        <ArtistBookingQuickModal
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          artist={artist}
          cityName={cityName}
        />
      )}

      {/* Read-Only Availability Calendar Modal */}
      {showAvailability && (
        <ArtistAvailabilityModal
          isOpen={showAvailability}
          onClose={() => setShowAvailability(false)}
          artist={artist}
          onSelectDate={() => {
            setShowAvailability(false);
            setShowBookingModal(true);
          }}
        />
      )}
    </motion.div>
  )
})

ArtistCard.displayName = 'ArtistCard';

export default memo(ArtistCard);
