"use client";

import React, { useState, useRef } from 'react';
import { bookingService } from '@/app/services/bookingService';
import { ArrowRight, CheckCircle2, ShieldCheck, Zap, Calendar, User, Phone, Tag } from 'lucide-react';

const EVENT_OCCASIONS = [
  'Wedding & Sangeet',
  'Cocktail & Reception',
  'Private House Party',
  'Corporate Gala / Event',
  'Birthday / Anniversary',
  'College Festival / Concert',
  'Other Celebration',
];

const BUDGET_RANGES = [
  '₹15,000 - ₹30,000 (Solo / Acoustic)',
  '₹30,000 - ₹60,000 (Duo / Trio Band)',
  '₹60,000 - ₹1,20,000 (Full Live Band)',
  '₹1,20,000+ (Grand Concert / Celebrity)',
];

export default function CityHeroBookingForm({ cityName = 'Your City', citySlug = '' }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [eventType, setEventType] = useState('Wedding & Sangeet');
  const [date, setDate] = useState('');
  const [budget, setBudget] = useState('₹15,000 - ₹30,000 (Solo / Acoustic)');
  
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [refCode, setRefCode] = useState('');
  const [waLink, setWaLink] = useState('');

  const phoneInputRef = useRef(null);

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
        budget,
        city: cityName,
        service: `Live Artist in ${cityName}`,
        formName: `City Hero Booking Form - ${cityName}`,
        source: `City Page /city/${citySlug}`,
        internalNotes: `Direct Hero Lead from /city/${citySlug}: ${name || 'Host'} (+91 ${cleanPhone}), Event: ${eventType}, Date: ${date || 'TBD'}, Budget: ${budget} in ${cityName}`,
      });

      setRefCode(res?.referenceCode || `MGN-${Math.floor(100000 + Math.random() * 900000)}`);
      setWaLink(res?.waUrl || `https://wa.me/918076515257?text=${encodeURIComponent(`Hello Magnevents, I submitted inquiry ${res?.referenceCode || ''} for ${eventType} in ${cityName}. Please share live artist availability.`)}`);
      setIsSubmitted(true);
    } catch (err) {
      console.error('Error submitting hero booking form:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <aside className="city-hero-form-panel" aria-label={`Book Live Artists in ${cityName}`}>
      <div className="city-form-head">
        <span className="city-form-kicker">
          <Zap size={11} className="city-kicker-icon" /> 0% Commission · Direct Booking
        </span>
        <h2>Check Live Availability in {cityName}</h2>
        <p>Get verified live singer &amp; band rate cards on WhatsApp within 5 minutes.</p>
      </div>

      {!isSubmitted ? (
        <form onSubmit={handleSubmit} className="city-hero-form">
          {/* Full Name */}
          <div className="city-form-group">
            <label htmlFor="city-form-name" className="city-form-label">
              <User size={13} /> Your Full Name
            </label>
            <input
              id="city-form-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="city-form-input"
            />
          </div>

          {/* WhatsApp Number with +91 */}
          <div className="city-form-group">
            <label htmlFor="city-form-phone" className="city-form-label">
              <Phone size={13} /> WhatsApp / Mobile Number <span className="city-form-req">*</span>
            </label>
            <div className={`city-form-phone-wrap ${phoneError ? 'has-error' : ''}`}>
              <div className="city-form-flag">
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
                id="city-form-phone"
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
                className="city-form-phone-input"
              />
            </div>
            {phoneError && <span className="city-form-error">{phoneError}</span>}
          </div>

          {/* Grid row: Event Occasion & Event Date */}
          <div className="city-form-row">
            <div className="city-form-group">
              <label htmlFor="city-form-occasion" className="city-form-label">
                <Tag size={13} /> Event Type
              </label>
              <select
                id="city-form-occasion"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="city-form-select"
              >
                {EVENT_OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>

            <div className="city-form-group">
              <label htmlFor="city-form-date" className="city-form-label">
                <Calendar size={13} /> Event Date
              </label>
              <input
                id="city-form-date"
                type="date"
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="city-form-input city-date-input"
              />
            </div>
          </div>

          {/* Budget Range */}
          <div className="city-form-group">
            <label htmlFor="city-form-budget" className="city-form-label">
              <span>💰 Budget Range</span>
            </label>
            <select
              id="city-form-budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="city-form-select"
            >
              {BUDGET_RANGES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="city-form-submit-btn"
          >
            <span>{isSubmitting ? 'Checking Availability...' : 'Check Live Availability & Get Quotes'}</span>
            <ArrowRight size={16} />
          </button>

          {/* Trust Guarantees */}
          <div className="city-form-trust">
            <span>
              <ShieldCheck size={14} className="city-trust-icon" /> 100% Artist Arrival Guarantee
            </span>
            <span className="city-trust-dot">•</span>
            <span>Fast 5-Min WhatsApp Reply</span>
          </div>
        </form>
      ) : (
        /* Confirmation Screen */
        <div className="city-form-success">
          <div className="city-success-badge">
            <CheckCircle2 size={36} color="#10B981" />
          </div>
          <h3>Availability Request Received!</h3>
          <p className="city-success-ref">
            Booking Reference: <strong>#{refCode}</strong>
          </p>
          <p className="city-success-desc">
            Our {cityName} artist coordinator is checking live dates right now and will WhatsApp artist video reels and direct pricing to <strong>+91 {phone}</strong> within 5 minutes.
          </p>

          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="city-success-wa-btn"
          >
            <span>⚡ Open WhatsApp with Coordinator</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setIsSubmitted(false);
              setPhone('');
              setName('');
            }}
            className="city-success-reset-btn"
          >
            Submit another inquiry
          </button>
        </div>
      )}
    </aside>
  );
}
