"use client";

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { bookingService } from '@/app/services/bookingService';
import { formatArtistDisplayName } from '@/app/utils/nameFormatter';
import { X, CheckCircle2, ShieldCheck, Zap, Calendar, User, Phone, Tag, ExternalLink, Star, ArrowRight } from 'lucide-react';
import '@/app/styles/components/ArtistBookingQuickModal.css';

const EVENT_OCCASIONS = [
  'Wedding & Sangeet',
  'Cocktail & Reception',
  'Private House Party',
  'Corporate Gala / Event',
  'Birthday / Anniversary',
  'College Festival / Concert',
  'Other Celebration',
];

export default function ArtistBookingQuickModal({
  isOpen = false,
  onClose,
  artist = {},
  cityName = 'Hyderabad',
  citySlug = '',
}) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [eventType, setEventType] = useState('Wedding & Sangeet');
  const [date, setDate] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [refCode, setRefCode] = useState('');
  const [waLink, setWaLink] = useState('');

  const phoneInputRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state when opened for a new artist
  useEffect(() => {
    if (isOpen) {
      setIsSubmitted(false);
      setPhoneError('');
      // Focus phone input on open after a brief delay
      setTimeout(() => {
        if (phoneInputRef.current) phoneInputRef.current.focus();
      }, 100);
    }
  }, [isOpen, artist]);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || !isOpen) return null;

  const displayName = formatArtistDisplayName(artist?.name, artist?.alias || artist?.stage_name);
  const artistCategory = artist?.category || artist?.subCategory || 'Live Performer';
  const effectiveCity = cityName && cityName !== 'All Cities' ? cityName : (artist?.city || 'Your City');
  
  const rawBase = (artist?.slug || artist?.stage_name || artist?.alias || artist?.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  const artistSlug = encodeURIComponent(
    artist?.artist_no && !rawBase.endsWith(String(artist?.artist_no))
      ? `${rawBase}-${artist?.artist_no}`
      : rawBase
  );

  const priceMin = artist?.price_min || artist?.priceMin || 15000;
  const priceMax = artist?.price_max || artist?.priceMax || 50000;
  const priceDisplay = `₹${Number(priceMin).toLocaleString('en-IN')}${priceMax && priceMax !== priceMin ? ` - ₹${Number(priceMax).toLocaleString('en-IN')}` : ' onwards'}`;

  const rating = artist?.rating ? Number(artist.rating).toFixed(1) : '4.9';
  const avatarImg = artist?.img || artist?.profile_image_url || 'https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev/assets/lux-singer-session.webp';
  const todayStr = new Date().toISOString().split('T')[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    setPhoneError('');

    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    if (!cleanPhone || cleanPhone.length < 10) {
      setPhoneError('Please enter a valid 10-digit mobile number');
      if (phoneInputRef.current) phoneInputRef.current.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      const res = bookingService.submitInstantRequest({
        name: name.trim() || 'Event Host',
        phone: cleanPhone,
        eventType,
        date: date || 'Date TBD',
        budget: priceDisplay,
        city: effectiveCity,
        artistName: displayName,
        service: `Live Booking for ${displayName} in ${effectiveCity}`,
        formName: `Artist Profile Card Quick Modal - ${displayName}`,
        source: `City Page /city/${citySlug || effectiveCity.toLowerCase()}`,
        internalNotes: `Direct Artist Inquiry for ${displayName} from ${effectiveCity}: Host ${name || 'Guest'} (+91 ${cleanPhone}), Event: ${eventType}, Date: ${date || 'TBD'}`,
      });

      const generatedCode = res?.referenceCode || `MGN-${Math.floor(100000 + Math.random() * 900000)}`;
      setRefCode(generatedCode);

      const msg = `Hello Magnevents! I submitted booking inquiry #${generatedCode} for ${displayName} (${artistCategory}) for my ${eventType} event on ${date || 'upcoming dates'} in ${effectiveCity}. Please share direct availability and final rate card!`;
      setWaLink(`https://wa.me/918076515257?text=${encodeURIComponent(msg)}`);
      setIsSubmitted(true);
    } catch (err) {
      console.error('Error submitting artist booking modal:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div className="abm-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Book ${displayName}`}>
      <div className="abm-dialog" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="abm-close-btn" aria-label="Close dialog">
          <X size={18} />
        </button>

        <div className="abm-top-pill-row">
          <span className="abm-status-pill">
            <span className="abm-pulse-dot" /> Live Availability Check
          </span>
        </div>

        {/* 1. Artist Snapshot Header */}
        <div className="abm-artist-card">
          <div className="abm-artist-row">
            <div className="abm-artist-avatar-wrap">
              <img
                src={avatarImg}
                alt={displayName}
                className="abm-artist-avatar"
                onError={(e) => {
                  e.target.src = 'https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev/assets/lux-singer-session.webp';
                }}
              />
            </div>
            <div className="abm-artist-info">
              <span className="abm-kicker-tag">
                <Zap size={10} /> DIRECT ARTIST BOOKING
              </span>
              <h2 className="abm-artist-name">
                <span>{displayName}</span>
                <span className="abm-verified-icon" title="Verified Magnevents Performer">✓</span>
              </h2>
              <p className="abm-artist-sub">
                📍 {effectiveCity} • {artistCategory}
              </p>
            </div>
            <div className="abm-range-box">
              <span className="abm-range-label">ESTIMATED RANGE</span>
              <span className="abm-range-val">{priceDisplay}</span>
              <span className="abm-range-sub">0% Middleman Fees</span>
            </div>
          </div>

          <div className="abm-profile-link-bar">
            <span>Want to listen to showreels &amp; stage videos?</span>
            <Link
              href={`/artist/${artistSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="abm-profile-link"
              onClick={onClose}
            >
              <span>View Full Profile &amp; Showreels</span>
              <ExternalLink size={12} />
            </Link>
          </div>
        </div>

        {/* 2. Main Booking Form */}
        <div className="abm-body">
          {!isSubmitted ? (
            <>
              {/* 3 Value Cards */}
              <div className="abm-feature-cards">
                <div className="abm-feature-card">
                  <span className="abm-feat-label">DIRECT RATES</span>
                  <span className="abm-feat-val">0% Middleman</span>
                </div>
                <div className="abm-feature-card">
                  <span className="abm-feat-label">WHATSAPP ⚡</span>
                  <span className="abm-feat-val">Reply in 5 Mins</span>
                </div>
                <div className="abm-feature-card">
                  <span className="abm-feat-label">GUARANTEED</span>
                  <span className="abm-feat-val">100% Protected</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="abm-form">
                {/* WhatsApp / Phone Input */}
                <div className="abm-field">
                  <label htmlFor="abm-phone" className="abm-label">
                    <Phone size={13} /> WhatsApp / Mobile Number <span className="abm-req">*</span>
                  </label>
                  <div className={`abm-phone-wrap ${phoneError ? 'has-error' : ''}`}>
                    <div className="abm-flag">
                      <svg viewBox="0 0 30 20" width="18" height="12" aria-hidden="true">
                        <rect width="30" height="6.67" fill="#FF9933" />
                        <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
                        <rect y="13.34" width="30" height="6.67" fill="#138808" />
                        <circle cx="15" cy="10" r="2.2" fill="#000080" />
                      </svg>
                      <span>+91</span>
                    </div>
                    <input
                      ref={phoneInputRef}
                      id="abm-phone"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setPhone(val);
                        if (phoneError) setPhoneError('');
                      }}
                      placeholder="Enter 10-digit mobile number"
                      className="abm-phone-input"
                    />
                  </div>
                  {phoneError && <span className="abm-error-msg">{phoneError}</span>}
                </div>

                {/* Event Type & Date */}
                <div className="abm-grid-row">
                  <div className="abm-field">
                    <label htmlFor="abm-occasion" className="abm-label">
                      <Tag size={13} /> Event Type
                    </label>
                    <select
                      id="abm-occasion"
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="abm-select"
                    >
                      {EVENT_OCCASIONS.map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="abm-field">
                    <label htmlFor="abm-date" className="abm-label">
                      <Calendar size={13} /> Event Date
                    </label>
                    <input
                      id="abm-date"
                      type="date"
                      min={todayStr}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="abm-input abm-date-input"
                    />
                  </div>
                </div>

                {/* Full Name (Optional) */}
                <div className="abm-field">
                  <label htmlFor="abm-name" className="abm-label">
                    <User size={13} /> Your Name (Optional)
                  </label>
                  <input
                    id="abm-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="abm-input"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="abm-submit-btn"
                >
                  <span>{isSubmitting ? 'Checking Availability...' : 'Check Availability & Send Quotes'}</span>
                  <ArrowRight size={16} />
                </button>

                {/* Trust Row */}
                <div className="abm-trust-bar">
                  <span>
                    <ShieldCheck size={13} className="abm-trust-icon" /> 100% Artist Arrival Guarantee
                  </span>
                  <span className="abm-trust-dot">•</span>
                  <span>WhatsApp Quote in 5 Mins</span>
                  <span className="abm-trust-dot">•</span>
                  <span>0% Middleman Markup</span>
                </div>
              </form>
            </>
          ) : (
            /* Confirmation View */
            <div className="abm-success-box">
              <div className="abm-success-badge">
                <CheckCircle2 size={36} color="#10B981" />
              </div>
              <h3>Availability Request Submitted!</h3>
              <p className="abm-ref-pill">Booking Inquiry #{refCode}</p>
              <p className="abm-success-desc">
                Our artist concierge for <strong>{effectiveCity}</strong> is confirming <strong>{displayName}</strong>&apos;s live schedule for {date || 'your event dates'}. We will WhatsApp unedited showreels and pricing to <strong>+91 {phone}</strong> within 5 minutes.
              </p>

              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="abm-wa-btn"
              >
                <span>⚡ Open WhatsApp with Coordinator</span>
              </a>

              <Link
                href={`/artist/${artistSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="abm-profile-btn-secondary"
                onClick={onClose}
              >
                <span>View {displayName}&apos;s Videos &amp; Full Profile ➔</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
