"use client";

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import '@/app/styles/pages/ArtistProfile.css';
import ArtistAvailabilityModal from '@/app/components/artists/ArtistAvailabilityModal';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';

const StarRating = ({ rating }) => {
  return (
    <div style={{ display: 'flex', gap: '4px', color: '#FFE032' }}>
      {[...Array(5)].map((_, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={i < rating ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
};

const InteractiveVideoCard = ({ vid }) => {
  const [isMuted, setIsMuted] = useState(true);

  const url = vid.video_url;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
  const match = url?.match(regExp);
  const ytId = match && match[2].length === 11 ? match[2] : null;

  const toggleMute = (e) => {
    e.stopPropagation();
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    const iframe = e.currentTarget.parentElement.querySelector('iframe');
    const nativeVideo = e.currentTarget.parentElement.querySelector('video');
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({
          event: 'command',
          func: newMutedState ? 'mute' : 'unMute',
          args: [],
        }),
        '*'
      );
    }
    if (nativeVideo) {
      nativeVideo.muted = newMutedState;
    }
  };

  return (
    <div
      className="modern-video-card"
      style={{
        borderRadius: '20px',
        overflow: 'hidden',
        background: '#0a0a0a',
        border: '1px solid rgba(255,255,255,0.05)',
        aspectRatio: '9/16',
        position: 'relative',
        boxShadow: '0 15px 35px rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {ytId ? (
        <div style={{ position: 'absolute', inset: -40, pointerEvents: 'none' }}>
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&controls=0&autoplay=1&mute=1&playsinline=1&iv_load_policy=3&fs=0&loop=1&playlist=${ytId}&enablejsapi=1`}
            style={{ width: '100%', height: '100%', border: 'none', objectFit: 'cover', transform: 'scale(1.4)' }}
            allow="autoplay; encrypted-media"
            allowFullScreen
            title={vid.topic || 'Live Performance'}
          />
        </div>
      ) : (
        <video
          src={url}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 1 }}
        />
      )}

      <div onClick={toggleMute} style={{ position: 'absolute', inset: 0, zIndex: 10, cursor: 'pointer' }}>
        <div
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)',
            borderRadius: '50%',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '18px',
          }}
        >
          {isMuted ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '40px 20px 24px',
          background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 60%, transparent 100%)',
          color: 'white',
          fontWeight: '800',
          fontSize: '16px',
          zIndex: 11,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          pointerEvents: 'none',
        }}
      >
        {vid.topic || 'Live Performance'}
      </div>
    </div>
  );
};

const ExpandableBio = ({ bio }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const bioText =
    bio ||
    "This artist is a spectacular performer known for bringing high energy and unforgettable moments to every stage. Whether it's a corporate event, a private wedding, or a grand festival, their versatile talent ensures the crowd is always engaged and amazed.";

  const shouldClamp = bioText.length > 150;

  return (
    <div className="bio-block">
      <h2 className="section-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
        Professional Bio
      </h2>
      <div style={{ position: 'relative' }}>
        <p className={`bio-text-content ${!isExpanded ? 'clamped' : ''}`}>{bioText}</p>

        {shouldClamp && (
          <button type="button" className="bio-see-more-btn" onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? 'Show Less' : 'See More'}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default function ArtistProfileClient({ initialArtist, initialVideos = [] }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const artist = initialArtist;
  const videos = initialVideos;

  useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedImage]);

  useEffect(() => {
    if (artist && typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('book') === 'true') {
        const displayName = formatArtistDisplayName(artist.name, artist.stage_name || artist.alias);
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('open-contact-modal', {
              detail: { type: 'booking', artist: { name: displayName, category: artist.category, city: artist.city } },
            })
          );
        }, 100);
      }
    }
  }, [artist]);

  useEffect(() => {
    if (artist && typeof window !== 'undefined') {
      const canonicalSlug = getCanonicalArtistSlug(artist);
      if (canonicalSlug && window.location.pathname !== `/artist/${canonicalSlug}`) {
        window.history.replaceState(null, '', `/artist/${canonicalSlug}${window.location.search}`);
      }
    }
  }, [artist]);

  if (!artist) {
    return (
      <main
        className="artist-profile-wrapper"
        style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '80px 20px' }}
      >
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '16px', color: '#fff', fontFamily: 'var(--font-display)' }}>Artist Not Found</h1>
          <p style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '24px', maxWidth: '480px', margin: '0 auto 24px' }}>
            The artist you are looking for is no longer active or the URL has changed. Discover verified live singers, bands, and DJs available for booking.
          </p>
          <a href="/artists" className="btn-primary-elegant" style={{ display: 'inline-block', padding: '12px 28px', textDecoration: 'none' }}>
            Browse All Verified Artists →
          </a>
        </div>
      </main>
    );
  }

  const name = formatArtistDisplayName(artist.name, artist.stage_name || artist.alias);
  const rawCategories = [
    artist.category,
    artist.sub_category,
    artist.genre,
    ...(Array.isArray(artist.genres) ? artist.genres : String(artist.genres || '').split(',')),
    ...(Array.isArray(artist.tags) ? artist.tags : String(artist.tags || '').split(',')),
  ]
    .filter(Boolean)
    .map((c) => String(c).trim())
    .filter((c) => c.length > 0 && c.toLowerCase() !== 'all');

  const uniqueCategories = Array.from(new Set(rawCategories)).slice(0, 4);
  const coverImage =
    artist.cover_image_url ||
    artist.profile_image_url ||
    (artist.artist_images && artist.artist_images.length > 0
      ? artist.artist_images[0].image_url
      : '/posters/wedding_sangeet_band.jpg');

  const galleryList = [
    ...(artist.cover_image_url ? [{ image_url: artist.cover_image_url }] : []),
    ...(artist.profile_image_url && artist.profile_image_url !== artist.cover_image_url
      ? [{ image_url: artist.profile_image_url }]
      : []),
    ...(artist.artist_images || []),
  ].filter((img, idx, arr) => img.image_url && arr.findIndex((x) => x.image_url === img.image_url) === idx);

  const handleOpenBooking = (preferredDate = null) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('open-contact-modal', {
          detail: {
            type: 'booking',
            artist: {
              name: name || artist?.name || '',
              category: artist?.category || '',
              city: artist?.city || '',
              image_url: coverImage || artist?.artist_images?.[0]?.image_url || '',
            },
            preferredDate: preferredDate || null,
          },
        })
      );
    }
  };

  const handleCheckDates = () => {
    const scheduleEl = document.getElementById('artist-schedule-section');
    if (scheduleEl) {
      scheduleEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      setShowAvailabilityModal(true);
    }
  };

  return (
    <main className="artist-profile-wrapper">
      <div className="artist-container">
        <section className="artist-hero-card">
          <div className="hero-bg-image" style={{ backgroundImage: `url(${coverImage})` }} />
          <div className="hero-gradient-overlay" />

          <div className="hero-content">
            <div className="hero-text-area">
              <h1 className="artist-name">
                <span>{name}</span>
                <span className="artist-verified-check" title="Verified Magnevents Artist">
                  ✓
                </span>
              </h1>

              <div className="artist-genres">
                {uniqueCategories.length > 0 ? (
                  uniqueCategories.map((cat, i) => (
                    <span key={i} className="genre-pill">
                      {cat}
                    </span>
                  ))
                ) : (
                  <span className="genre-pill">Live Performer</span>
                )}
              </div>

              <div className="hero-actions">
                <button type="button" className="btn-primary-elegant" onClick={() => handleOpenBooking()}>
                  Book Performance
                </button>
                <button
                  type="button"
                  className="btn-secondary-elegant"
                  style={{ borderColor: 'rgba(52, 211, 153, 0.5)', color: '#34d399', background: 'rgba(52, 211, 153, 0.08)' }}
                  onClick={handleCheckDates}
                >
                  📅 Check Free Dates
                </button>
              </div>
            </div>

            <div className="hero-stats">
              <div className="stat-item">
                <div className="stat-value">{(Number(artist.rating) || 4.8).toFixed(1)}</div>
                <div className="stat-label" style={{ marginTop: '4px' }}>
                  <StarRating rating={Math.round(Number(artist.rating) || 5)} />
                </div>
                <div className="stat-sublabel">Rating</div>
              </div>
              {artist.successful_bookings > 0 && (
                <>
                  <div className="stat-divider" />
                  <div className="stat-item">
                    <div className="stat-value">{artist.successful_bookings}</div>
                    <div style={{ height: '14px' }} />
                    <div className="stat-sublabel">SHOWS</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="info-section" style={{ marginTop: '40px' }}>
          <h2 className="section-title">Performance Formats &amp; Videos</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '30px', marginTop: '20px' }}>
            {videos.length > 0 ? (
              videos.map((vid, idx) => <InteractiveVideoCard key={vid.id || idx} vid={vid} />)
            ) : (
              <p style={{ color: 'rgba(255,255,255,0.5)' }}>No videos available for this artist yet.</p>
            )}
          </div>
        </section>

        <section className="info-section" style={{ marginTop: '40px' }}>
          <h2 className="section-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            Artist Information
          </h2>

          <div className="info-grid">
            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <span className="info-label">Location</span>
              <span className="info-value">{artist.city || 'India'}</span>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <span className="info-label">Category</span>
              <span className="info-value">{artist.category || 'Live Musician'}</span>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21.54 15H17a2 2 0 0 0-2 2v4.54" />
                  <path d="M7 3.34V5a3 3 0 0 0 3 3v0a2 2 0 0 1 2 2v0c0 1.1.9 2 2 2v0a2 2 0 0 0 2-2v0c0-1.1.9-2 2-2h3.17" />
                  <path d="M11 21.95V18a2 2 0 0 0-2-2v0a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05" />
                  <circle cx="12" cy="12" r="10" />
                </svg>
              </div>
              <span className="info-label">Languages</span>
              <span className="info-value">{artist.performing_language || 'English, Hindi'}</span>
            </div>

            {(artist.original_price || artist.price_min) && artist.exclusive_price && (
              <>
                <div className="info-card">
                  <div className="info-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </div>
                  <span className="info-label">Original Price</span>
                  <span className="info-value price-strike">₹{(artist.original_price || artist.price_min).toLocaleString()}</span>
                </div>

                <div className="info-card">
                  <div className="info-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </div>
                  <span className="info-label">Exclusive Price</span>
                  <span className="info-value price-exclusive">₹{artist.exclusive_price.toLocaleString()}</span>
                </div>
              </>
            )}
          </div>

          <ExpandableBio bio={artist.bio} />
        </section>

        {galleryList.length > 0 && (
          <section className="info-section">
            <h2 className="section-title">Photo Gallery</h2>
            <div className="gallery-grid">
              {galleryList.map((img, idx) => (
                <div
                  key={idx}
                  className="gallery-item"
                  onClick={() => setSelectedImage(img.image_url)}
                  style={{ cursor: 'pointer', aspectRatio: '1/1', position: 'relative' }}
                >
                  <Image
                    src={img.image_url}
                    alt={`${name} gallery ${idx + 1}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    style={{ objectFit: 'cover' }}
                    className="gallery-image"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="info-section" id="artist-schedule-section" style={{ marginTop: '50px' }}>
          <ArtistAvailabilityModal
            isInPage={true}
            artist={artist}
            onSelectDate={(selectedDate) => {
              handleOpenBooking(selectedDate);
            }}
          />
        </section>
      </div>

      {selectedImage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="lightbox-overlay" onClick={() => setSelectedImage(null)}>
            <button
              type="button"
              className="lightbox-close"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImage(null);
              }}
              aria-label="Close"
            >
              &times;
            </button>

            {galleryList.findIndex((img) => img.image_url === selectedImage) > 0 && (
              <button
                type="button"
                className="lightbox-prev"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = galleryList.findIndex((img) => img.image_url === selectedImage);
                  if (idx > 0) setSelectedImage(galleryList[idx - 1].image_url);
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
            )}

            <div className="lightbox-image-container relative w-[90vw] h-[90vh]">
              <Image
                src={selectedImage}
                alt="Expanded view"
                fill
                style={{ objectFit: 'contain' }}
                className="lightbox-image"
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {galleryList.findIndex((img) => img.image_url === selectedImage) < galleryList.length - 1 && (
              <button
                type="button"
                className="lightbox-next"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = galleryList.findIndex((img) => img.image_url === selectedImage);
                  if (idx < galleryList.length - 1) setSelectedImage(galleryList[idx + 1].image_url);
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            )}
          </div>,
          document.body
        )}

      <ArtistAvailabilityModal
        isOpen={showAvailabilityModal}
        onClose={() => setShowAvailabilityModal(false)}
        artist={artist}
        onSelectDate={(selectedDate) => {
          setShowAvailabilityModal(false);
          handleOpenBooking(selectedDate);
        }}
      />
    </main>
  );
}
