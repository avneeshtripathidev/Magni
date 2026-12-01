"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Sparkles,
  Star,
  MapPin,
  Music,
  Calendar,
  Play,
  ShieldCheck,
  Check,
  Phone,
  ArrowRight,
  Crown,
  Heart,
  Users,
  Clock,
  Award,
  X,
} from 'lucide-react';
import VideoModal from '@/app/components/home/VideoModal';
import { bookingService } from '@/app/services/bookingService';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';
import '@/app/styles/components/HeroVideos.css';
import '@/app/styles/pages/WeddingsPage.css';

const FUNCTION_FILTERS = [
  { id: 'all', label: 'All Shadi Ceremonies' },
  { id: 'mehendi', label: 'Haldi & Mehendi' },
  { id: 'sangeet', label: 'Sangeet & Cocktail' },
  { id: 'sufi', label: 'Sufi & Qawwali Mehfil' },
  { id: 'reception', label: 'Baraat, Varmala & Reception' },
];

const SHADI_RITUAL_TIMELINE = [
  {
    time: 'Day 1 • Afternoon',
    name: 'Haldi & Mehendi',
    note: 'Folk vocalists, dholak beats & acoustic unplugged sets for sunny courtyard warmth.',
  },
  {
    time: 'Day 1 • Night',
    name: 'Sangeet & Cocktail',
    note: 'High-energy Bollywood live bands, percussionists & celebrity DJs to pack the floor.',
  },
  {
    time: 'Day 2 • Twilight',
    name: 'Baraat & Varmala',
    note: 'Punjabi dhol masters, brass fusion & classical bansuri flute melodies for sacred vows.',
  },
  {
    time: 'Day 2 • Gala',
    name: 'Sufi & Reception',
    note: 'Candlelit Sufi mehfils, vintage ghazal maestros & bilingual celebration anchors.',
  },
];

const WEDDING_CITIES = [
  'All Cities',
  'Delhi NCR',
  'Mumbai',
  'Udaipur',
  'Jaipur',
  'Bangalore',
  'Goa',
  'Gurgaon',
  'Hyderabad',
];

const CURATED_FORMATS = [
  {
    id: 'sufi',
    filterKey: 'sufi',
    tag: 'Royal Evening Ceremony',
    title: 'Sufi & Qawwali Nights',
    desc: 'Candlelit harmonium, tabla, and soaring Sufi ensembles crafted for soulful family mehfils and cocktail evenings.',
    startingFrom: '₹40,000',
    cta: 'Explore Sufi Artists',
    icon: Crown,
    formEvent: 'Sufi & Qawwali Night',
  },
  {
    id: 'mehendi',
    filterKey: 'mehendi',
    tag: 'Daylight Sundowner',
    title: 'Acoustic Sunset Mehendi',
    desc: 'Breezy unplugged Bollywood vocalists, acoustic guitarists, and percussionists designed for garden & poolside Haldi.',
    startingFrom: '₹10,000',
    cta: 'Explore Mehendi Acts',
    icon: Sparkles,
    formEvent: 'Mehendi & Haldi Sundowner',
  },
  {
    id: 'sangeet',
    filterKey: 'sangeet',
    tag: 'Peak Dancefloor Energy',
    title: 'High-Energy Bollywood Bands',
    desc: '5 to 6-piece concert live bands with brass, guitars, and choreographed Sangeet medleys built to pack the stage.',
    startingFrom: '₹30,000',
    cta: 'Explore Sangeet Bands',
    icon: Music,
    formEvent: 'Wedding Sangeet & Cocktail',
  },
  {
    id: 'reception',
    filterKey: 'reception',
    tag: 'Turnkey Grandeur',
    title: 'Celebrity Anchors & DJs',
    desc: 'Charismatic bilingual wedding emcees, celebrity DJs with Pioneer consoles, and high-voltage Punjabi Dhol teams.',
    startingFrom: '₹25,000',
    cta: 'Explore Reception Talent',
    icon: Award,
    formEvent: 'Grand Reception Gala',
  },
];

const BUDGET_TIERS = [
  '₹25,000 - ₹50,000',
  '₹50,000 - ₹1,00,000',
  '₹1,00,000 - ₹2,50,000',
  '₹2,50,000+',
];

const DEFAULT_ARTIST_POSTER =
  'https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev/assets/lux-wedding-celebration.webp';

function matchesFunctionFilter(artist, filterId) {
  if (!filterId || filterId === 'all') return true;
  const text = `${artist?.category || ''} ${artist?.sub_category || ''} ${artist?.subCategory || ''} ${artist?.bio || ''} ${artist?.genre || ''}`.toLowerCase();
  if (filterId === 'sufi') {
    return /sufi|ghazal|qawwal|classical|acoustic/.test(text);
  }
  if (filterId === 'mehendi') {
    return /singer|acoustic|unplugged|flute|folk|indie|guitar/.test(text);
  }
  if (filterId === 'sangeet') {
    return /band|dj|bollywood|punjabi|singer|rock/.test(text);
  }
  if (filterId === 'reception') {
    return /band|anchor|emcee|dj|sufi|symphony|singer/.test(text);
  }
  return true;
}

export default function WeddingsExperience({
  initialArtists = [],
  initialVideos = [],
  initialPackages = [],
  initialTestimonials = [],
}) {
  const [activeFunction, setActiveFunction] = useState('all');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [activeShowcaseId, setActiveShowcaseId] = useState('sangeet');
  const [activeVideo, setActiveVideo] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Lead Capture Form State (shared between Concierge Section and Slide-Over Drawer)
  const [selectedArtistName, setSelectedArtistName] = useState('');
  const [selectedPackageName, setSelectedPackageName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [weddingCity, setWeddingCity] = useState('Delhi NCR');
  const [functionType, setFunctionType] = useState('Wedding Sangeet & Cocktail');
  const [estimatedBudget, setEstimatedBudget] = useState('₹50,000 - ₹1,00,000');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const conciergeRef = useRef(null);
  const rosterRef = useRef(null);
  const nameInputRef = useRef(null);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const filteredArtists = useMemo(() => {
    const list = (initialArtists || []).filter((artist) => {
      const fnOk = matchesFunctionFilter(artist, activeFunction);
      const cityOk =
        selectedCity === 'All Cities' ||
        `${artist.city || ''} ${artist.state || ''}`
          .toLowerCase()
          .includes(selectedCity.toLowerCase().split(' ')[0]);
      return fnOk && cityOk;
    });
    return list.slice(0, 6);
  }, [initialArtists, activeFunction, selectedCity]);

  const scrollToConcierge = ({ artistName = '', packageName = '', budget = '', event = '' } = {}) => {
    if (artistName) setSelectedArtistName(artistName);
    if (packageName) setSelectedPackageName(packageName);
    if (budget) setEstimatedBudget(budget);
    if (event) setFunctionType(event);
    setSubmittedResult(null);
    if (conciergeRef.current) {
      conciergeRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      if (nameInputRef.current) nameInputRef.current.focus();
    }, 450);
  };

  const openConciergeDrawer = ({ artistName = '', packageName = '', budget = '', event = '' } = {}) => {
    if (artistName) setSelectedArtistName(artistName);
    if (packageName) setSelectedPackageName(packageName);
    if (budget) setEstimatedBudget(budget);
    if (event) setFunctionType(event);
    setSubmittedResult(null);
    setDrawerOpen(true);
  };

  const handleConciergeSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const cleanPhone = phone.replace(/\D/g, '');
    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (cleanPhone.length < 10) {
      nextErrors.phone = 'Enter a valid 10-digit WhatsApp mobile number.';
    }
    if (!eventDate) {
      nextErrors.eventDate = 'Select your tentative wedding or ceremony date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await bookingService.submitRequest({
        name: fullName.trim(),
        phone: cleanPhone,
        date: eventDate,
        city: weddingCity,
        location: weddingCity,
        eventType: functionType,
        budget: estimatedBudget,
        selectedArtist: selectedArtistName || null,
        selectedPlan: selectedPackageName
          ? { name: selectedPackageName, price: estimatedBudget }
          : null,
        category: 'Wedding Live Entertainment',
        formName: 'Luxury Weddings Concierge Form',
        formType: 'booking',
        sourceForm: 'weddings_landing_page',
        message: `Wedding Inquiry (${functionType}) in ${weddingCity} on ${eventDate}. Budget: ${estimatedBudget}.${selectedArtistName ? ` Requested Artist: ${selectedArtistName}.` : ''}${selectedPackageName ? ` Package: ${selectedPackageName}.` : ''}`,
      });
      setSubmittedResult({
        referenceCode: res?.referenceCode,
        waUrl: res?.waUrl,
      });
    } catch {
      setErrors({ form: 'Unable to submit request right now. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderFormFields = (idPrefix) => (
    <form onSubmit={handleConciergeSubmit} noValidate>
      {(selectedArtistName || selectedPackageName) && (
        <div className="wed-selected-context">
          <span>
            Selected:{' '}
            <strong>{selectedArtistName || selectedPackageName}</strong>
          </span>
          <button
            type="button"
            className="wed-clear-btn"
            onClick={() => {
              setSelectedArtistName('');
              setSelectedPackageName('');
            }}
          >
            Clear
          </button>
        </div>
      )}

      {errors.form && (
        <p className="wed-error-text" role="alert" style={{ marginBottom: 14 }}>
          {errors.form}
        </p>
      )}

      <div className="wed-form-grid">
        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-name`}>
            Full Name *
          </label>
          <input
            ref={idPrefix === 'inline' ? nameInputRef : undefined}
            id={`${idPrefix}-name`}
            type="text"
            placeholder="e.g. Ananya & Kabir"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
            }}
            aria-invalid={Boolean(errors.fullName)}
            className={`wed-input ${errors.fullName ? 'has-error' : ''}`}
            required
          />
          {errors.fullName && (
            <span className="wed-error-text" role="alert">
              {errors.fullName}
            </span>
          )}
        </div>

        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-phone`}>
            WhatsApp Phone Number *
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit WhatsApp number"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
            }}
            aria-invalid={Boolean(errors.phone)}
            className={`wed-input ${errors.phone ? 'has-error' : ''}`}
            required
          />
          {errors.phone && (
            <span className="wed-error-text" role="alert">
              {errors.phone}
            </span>
          )}
        </div>

        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-date`}>
            Wedding / Ceremony Date *
          </label>
          <input
            id={`${idPrefix}-date`}
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={eventDate}
            onChange={(e) => {
              setEventDate(e.target.value);
              if (errors.eventDate) setErrors((prev) => ({ ...prev, eventDate: '' }));
            }}
            aria-invalid={Boolean(errors.eventDate)}
            className={`wed-input ${errors.eventDate ? 'has-error' : ''}`}
            required
          />
          {errors.eventDate && (
            <span className="wed-error-text" role="alert">
              {errors.eventDate}
            </span>
          )}
        </div>

        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-city`}>
            Wedding City
          </label>
          <select
            id={`${idPrefix}-city`}
            value={weddingCity}
            onChange={(e) => setWeddingCity(e.target.value)}
            className="wed-select"
          >
            {WEDDING_CITIES.filter((c) => c !== 'All Cities').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="Destination Wedding (Other)">Destination Wedding (Other)</option>
          </select>
        </div>

        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-fn`}>
            Function Type
          </label>
          <select
            id={`${idPrefix}-fn`}
            value={functionType}
            onChange={(e) => setFunctionType(e.target.value)}
            className="wed-select"
          >
            <option value="Wedding Sangeet & Cocktail">Wedding Sangeet &amp; Cocktail</option>
            <option value="Sufi & Qawwali Night">Sufi &amp; Qawwali Night</option>
            <option value="Mehendi & Haldi Sundowner">Mehendi &amp; Haldi Sundowner</option>
            <option value="Baraat & Varmala">Baraat &amp; Varmala</option>
            <option value="Grand Reception Gala">Grand Reception Gala</option>
            <option value="Full Destination Wedding Weekend">Full Destination Wedding Weekend</option>
          </select>
        </div>

        <div className="wed-field">
          <label className="wed-label" htmlFor={`${idPrefix}-budget`}>
            Estimated Budget
          </label>
          <select
            id={`${idPrefix}-budget`}
            value={estimatedBudget}
            onChange={(e) => setEstimatedBudget(e.target.value)}
            className="wed-select"
          >
            {BUDGET_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        </div>

        <div className="wed-field is-full" style={{ marginTop: 6 }}>
          <button
            type="submit"
            disabled={submitting}
            className="wed-btn-coral"
            style={{ width: '100%' }}
          >
            <Calendar size={18} aria-hidden="true" />
            <span>
              {submitting ? 'Confirming Concierge Request...' : 'Lock Artist Date & Get Wedding Quotes'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );

  const renderConfirmedBox = () => (
    <div className="wed-confirm-card" role="status" aria-live="polite">
      <ShieldCheck size={38} color="var(--color-marigold)" aria-hidden="true" style={{ margin: '0 auto 10px' }} />
      <h3 className="wed-pkg-name">Wedding Concierge Request Confirmed</h3>
      {submittedResult?.referenceCode && (
        <div className="wed-ref-pill">REF: {submittedResult.referenceCode}</div>
      )}
      <p className="wed-section-subtitle" style={{ margin: '0 auto 20px' }}>
        Our luxury wedding specialist has received your dates for <strong>{weddingCity}</strong> and will share curated artist reels and direct availability on WhatsApp at <strong>+91 {phone}</strong> within 10 minutes.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {submittedResult?.waUrl && (
          <a
            href={submittedResult.waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="wed-btn-coral"
          >
            <Phone size={16} aria-hidden="true" />
            <span>Continue on WhatsApp</span>
          </a>
        )}
        <button
          type="button"
          className="wed-btn-glass"
          onClick={() => setSubmittedResult(null)}
        >
          Submit Another Function
        </button>
      </div>
    </div>
  );

  return (
    <main className="wed-page">
      {/* ====================================================================
          ANIMATED INDIAN SHADI PALACE BACKDROP (ROTATING MANDALAS & DIYAS)
         ==================================================================== */}
      <div className="wed-ambient-canvas" aria-hidden="true">
        <div className="wed-palace-aura wed-aura-top" />
        <div className="wed-palace-aura wed-aura-bottom" />

        {/* Central Rotating Indian Mandala */}
        <div className="wed-mandala-stage">
          <svg
            viewBox="0 0 400 400"
            fill="none"
            className="wed-mandala-outer"
          >
            <circle cx="200" cy="200" r="188" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="200" cy="200" r="158" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="200" cy="200" r="122" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" />
            <circle cx="200" cy="200" r="78" stroke="currentColor" strokeWidth="1.2" />
            {Array.from({ length: 16 }).map((_, idx) => {
              const angle = idx * 22.5;
              return (
                <g key={idx} transform={`rotate(${angle} 200 200)`}>
                  <path
                    d="M200 18 C212 52 212 88 200 116 C188 88 188 52 200 18 Z"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <circle cx="200" cy="30" r="3" fill="currentColor" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Secondary Side Mandala */}
        <svg viewBox="0 0 300 300" fill="none" className="wed-mandala-side">
          <circle cx="150" cy="150" r="140" stroke="currentColor" strokeWidth="1" strokeDasharray="5 7" />
          <circle cx="150" cy="150" r="102" stroke="currentColor" strokeWidth="1.1" />
          {Array.from({ length: 12 }).map((_, idx) => (
            <path
              key={idx}
              transform={`rotate(${idx * 30} 150 150)`}
              d="M150 22 C160 52 160 80 150 105 C140 80 140 52 150 22 Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          ))}
        </svg>

        {/* Rising Candlelit Diya / Genda Phool Sparks */}
        <div className="wed-diya-sparks">
          <span className="wed-spark wed-spark-1" />
          <span className="wed-spark wed-spark-2" />
          <span className="wed-spark wed-spark-3" />
          <span className="wed-spark wed-spark-4" />
          <span className="wed-spark wed-spark-5" />
          <span className="wed-spark wed-spark-6" />
          <span className="wed-spark wed-spark-7" />
          <span className="wed-spark wed-spark-8" />
        </div>
      </div>

      {/* ====================================================================
          1. CINEMATIC INDIAN SHADI HERO + ANIMATED STAGE LAYER
         ==================================================================== */}
      <section className="wed-hero" aria-label="Luxury Indian Shadi Entertainment Hero">
        <div className="wed-hero-video-layer" aria-hidden="true">
          <video
            className="wed-hero-bg-video"
            src="/videos/terrace_sundowner_jam.mp4"
            poster="/posters/wedding_band_original.webp"
            autoPlay
            muted
            loop
            playsInline
          />
          <div className="wed-hero-video-veil" />
        </div>

        <div className="wed-container">
          <div className="wed-hero-inner">
            {/* Traditional Indian Scalloped Toran Arch Accent */}
            <svg viewBox="0 0 520 36" fill="none" className="wed-toran-ornament" aria-hidden="true">
              <path
                d="M10 8 Q70 30 135 12 Q200 32 260 10 Q320 32 385 12 Q450 30 510 8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="135" cy="14" r="4" fill="currentColor" />
              <circle cx="260" cy="12" r="5" fill="currentColor" />
              <circle cx="385" cy="14" r="4" fill="currentColor" />
              <circle cx="72" cy="21" r="2.5" fill="var(--color-coral)" />
              <circle cx="198" cy="21" r="2.5" fill="var(--color-coral)" />
              <circle cx="322" cy="21" r="2.5" fill="var(--color-coral)" />
              <circle cx="448" cy="21" r="2.5" fill="var(--color-coral)" />
            </svg>

            <div className="wed-trust-pill">
              <span className="wed-trust-dot" aria-hidden="true" />
              <span>Shadi &amp; Sangeet Special • 500+ Verified Indian Wedding Artists</span>
            </div>

            <h1 className="wed-hero-title">
              Royal Live Music for Your{' '}
              <span className="wed-hero-accent">Grand Indian Shadi</span>
            </h1>

            <p className="wed-hero-subtitle">
              From sunlit Haldi-Mehendi folk &amp; acoustic sets to candlelit Sufi Mehfils, grand Sangeet bands, and Varmala flute symphonies — curate every Indian wedding ritual directly with 0% agency commission.
            </p>

            <div className="wed-hero-actions">
              <button
                type="button"
                className="wed-btn-coral"
                onClick={() => openConciergeDrawer()}
              >
                <Calendar size={18} aria-hidden="true" />
                <span>Check Wedding Availability</span>
              </button>

              <button
                type="button"
                className="wed-btn-glass"
                onClick={() => {
                  if (rosterRef.current) {
                    rosterRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
              >
                <span>Explore Wedding Roster</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>

            {/* Quick Wedding Event Filter Bar */}
            <div className="wed-filter-bar" aria-label="Filter wedding roster by ceremony and city">
              <div className="wed-filter-pills" role="tablist" aria-label="Wedding ceremony filters">
                {FUNCTION_FILTERS.map((fn) => (
                  <button
                    key={fn.id}
                    type="button"
                    role="tab"
                    aria-selected={activeFunction === fn.id}
                    className={`wed-filter-pill ${activeFunction === fn.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveFunction(fn.id);
                      if (fn.id !== 'all') setActiveShowcaseId(fn.id);
                    }}
                  >
                    {fn.label}
                  </button>
                ))}
              </div>

              <div className="wed-city-select-wrap">
                <MapPin size={16} aria-hidden="true" />
                <label htmlFor="hero-city-filter" className="sr-only">
                  Select wedding city
                </label>
                <select
                  id="hero-city-filter"
                  className="wed-city-select"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                >
                  {WEDDING_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          2. CURATED WEDDING FUNCTION SHOWCASE (INTERACTIVE TABS + BENTO GRID)
         ==================================================================== */}
      <section className="wed-section" aria-labelledby="ceremonies-heading">
        <div className="wed-container">
          <div className="wed-section-head">
            <div>
              <span className="wed-eyebrow">
                <Heart size={13} aria-hidden="true" />
                Curated by Ceremony
              </span>
              <h2 id="ceremonies-heading" className="wed-section-title">
                Signature Soundscapes for Every Wedding Ritual
              </h2>
              <p className="wed-section-subtitle">
                Select a ceremony format to highlight matching talent in our verified wedding roster or lock an enquiry for that function.
              </p>
            </div>

            <div className="wed-ceremony-tabs" role="tablist" aria-label="Curated ceremony highlights">
              {CURATED_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  role="tab"
                  aria-selected={activeShowcaseId === fmt.id}
                  className={`wed-ceremony-tab ${activeShowcaseId === fmt.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveShowcaseId(fmt.id);
                    setActiveFunction(fmt.filterKey);
                  }}
                >
                  <fmt.icon size={16} aria-hidden="true" />
                  <span>{fmt.title.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

            <div className="wed-bento-grid">
            {CURATED_FORMATS.map((fmt) => {
              const Icon = fmt.icon;
              const isHighlighted = activeShowcaseId === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  className={`wed-bento-card ${isHighlighted ? 'is-highlighted' : ''}`}
                  onClick={() => {
                    setActiveShowcaseId(fmt.id);
                    setActiveFunction(fmt.filterKey);
                    scrollToConcierge({ event: fmt.formEvent });
                  }}
                >
                  <div>
                    <div className="wed-bento-icon" aria-hidden="true">
                      <Icon size={22} />
                    </div>
                    <span className="wed-bento-tag">{fmt.tag}</span>
                    <h3 className="wed-bento-title">{fmt.title}</h3>
                    <p className="wed-bento-desc">{fmt.desc}</p>
                  </div>
                  <div className="wed-bento-footer">
                    <span>From {fmt.startingFrom}</span>
                    <ArrowRight size={16} color="var(--color-marigold)" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* 4-Step Shadi Ritual Soundtrack Timeline */}
          <div className="wed-ritual-strip" aria-label="Indian wedding ceremony music flow">
            {SHADI_RITUAL_TIMELINE.map((step) => (
              <div key={step.name} className="wed-ritual-step">
                <span className="wed-ritual-time">{step.time}</span>
                <h3 className="wed-ritual-name">{step.name}</h3>
                <p className="wed-ritual-note">{step.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. FEATURED WEDDING ARTISTS GRID (LIVE SUPABASE DATA)
         ==================================================================== */}
      <section ref={rosterRef} id="wedding-roster" className="wed-section wed-section-alt" aria-labelledby="roster-heading">
        <div className="wed-container">
          <div className="wed-section-head">
            <div>
              <span className="wed-eyebrow">
                <Crown size={13} aria-hidden="true" />
                Verified Wedding Roster
              </span>
              <h2 id="roster-heading" className="wed-section-title">
                Featured Wedding Performers
              </h2>
              <p className="wed-section-subtitle">
                Auditioned vocalists, bands, Sufi ensembles, and wedding DJs rated by Indian host families.
              </p>
            </div>
            <Link href="/artists" className="wed-btn-glass">
              <span>View Full Directory</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {filteredArtists.length > 0 ? (
            <div className="wed-artists-grid">
              {filteredArtists.map((artist) => {
                const displayName = formatArtistDisplayName(artist.name, artist.stage_name || artist.alias);
                const imgSrc =
                  artist.img ||
                  artist.image_url ||
                  artist.cover_image_url ||
                  artist.artist_images?.[0]?.image_url ||
                  DEFAULT_ARTIST_POSTER;
                const ratingVal = Number(artist.rating || 4.9).toFixed(1);
                const showsVal = artist.reviews_count || artist.successful_bookings || 35;
                const priceMin = Number(artist.price_min || 15000);
                const artistSlug = getCanonicalArtistSlug(artist);

                return (
                  <article key={artist.id || displayName} className="wed-artist-card">
                    <div className="wed-artist-media">
                      <Image
                        src={imgSrc}
                        alt={`${displayName} live wedding performer`}
                        fill
                        sizes="(max-width: 680px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="wed-artist-img"
                      />
                      <div className="wed-artist-media-scrim" aria-hidden="true" />
                      <span className="wed-verified-badge">
                        <ShieldCheck size={13} aria-hidden="true" />
                        <span>Verified Wedding Artist</span>
                      </span>
                      <span className="wed-rating-badge">
                        <Star size={12} fill="currentColor" aria-hidden="true" />
                        <span>{ratingVal}</span>
                      </span>
                    </div>

                    <div className="wed-artist-body">
                      <div className="wed-artist-meta-top">
                        <span className="wed-genre-pill">
                          {artist.category || 'Live Performer'}
                        </span>
                        <span className="wed-artist-city">
                          <MapPin size={13} aria-hidden="true" />
                          <span>{artist.city || 'Delhi NCR'}</span>
                        </span>
                      </div>

                      <h3 className="wed-artist-name">{displayName}</h3>
                      <p className="wed-artist-shows">
                        {showsVal}+ Verified Wedding &amp; Gala Shows
                        {artist.sub_category || artist.subCategory
                          ? ` • ${artist.sub_category || artist.subCategory}`
                          : ''}
                      </p>

                      <div className="wed-artist-price-row">
                        <span className="wed-price-label">Starting Fee</span>
                        <span className="wed-price-val">
                          ₹{priceMin.toLocaleString('en-IN')}
                          {artist.price_max
                            ? ` - ₹${Number(artist.price_max).toLocaleString('en-IN')}`
                            : '+'}
                        </span>
                      </div>

                      <div className="wed-artist-actions">
                        <button
                          type="button"
                          className="wed-card-cta"
                          onClick={() =>
                            openConciergeDrawer({
                              artistName: displayName,
                              event:
                                activeFunction === 'sufi'
                                  ? 'Sufi & Qawwali Night'
                                  : activeFunction === 'mehendi'
                                    ? 'Mehendi & Haldi Sundowner'
                                    : 'Wedding Sangeet & Cocktail',
                            })
                          }
                        >
                          <span>Book for Wedding</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </button>
                        <Link
                          href={`/artist/${artistSlug}`}
                          className="wed-card-profile-link"
                          prefetch={false}
                        >
                          Profile
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="wed-empty-state">
              <h3 className="wed-artist-name">No exact match for that city + ceremony filter</h3>
              <p className="wed-section-subtitle" style={{ margin: '8px auto 20px' }}>
                Our pan-India touring roster travels seamlessly to palace and destination venues across India.
              </p>
              <button
                type="button"
                className="wed-btn-coral"
                onClick={() => {
                  setActiveFunction('all');
                  setSelectedCity('All Cities');
                }}
              >
                Show All Wedding Artists
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          4. LIVE PERFORMANCE REELS / SOUNDCHECK PREVIEW (service_videos)
         ==================================================================== */}
      <section className="wed-section" aria-labelledby="reels-heading">
        <div className="wed-container">
          <div className="wed-section-head">
            <div>
              <span className="wed-eyebrow">
                <Play size={12} aria-hidden="true" />
                Live Stage Reels
              </span>
              <h2 id="reels-heading" className="wed-section-title">
                Experience the Stage Energy Before You Book
              </h2>
              <p className="wed-section-subtitle">
                Unedited wedding soundcheck and performance reels recorded live at celebrations across India.
              </p>
            </div>
          </div>

          <div className="wed-reels-grid">
            {initialVideos.map((vid, idx) => (
              <article key={vid.id || idx} className="wed-reel-card">
                <div className="wed-reel-thumb-wrap">
                  <Image
                    src={vid.poster || DEFAULT_ARTIST_POSTER}
                    alt={vid.title}
                    fill
                    sizes="(max-width: 680px) 100vw, 33vw"
                    className="wed-reel-thumb"
                  />
                  <div className="wed-artist-media-scrim" aria-hidden="true" />
                  <button
                    type="button"
                    className="wed-reel-play-btn"
                    aria-label={`Play performance reel: ${vid.title}`}
                    onClick={() =>
                      setActiveVideo({
                        title: vid.title,
                        url: vid.video_url || vid.videoUrl,
                        orientation: 'landscape',
                      })
                    }
                  >
                    <Play size={24} fill="currentColor" aria-hidden="true" />
                  </button>
                </div>
                <div className="wed-reel-body">
                  <span className="wed-genre-pill">{vid.category || 'Wedding Live'}</span>
                  <h3 className="wed-reel-title">{vid.title}</h3>
                  <p className="wed-reel-meta">
                    {vid.artistName || 'Magnevents Curated'} • {vid.topic || 'Live Soundcheck Preview'}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          5. BESPOKE WEDDING PACKAGES (pricing_plans / fallback tiers)
         ==================================================================== */}
      <section className="wed-section wed-section-alt" aria-labelledby="packages-heading">
        <div className="wed-container">
          <div className="wed-section-head is-centered">
            <span className="wed-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              Transparent Wedding Tiers
            </span>
            <h2 id="packages-heading" className="wed-section-title">
              Bespoke Wedding Entertainment Packages
            </h2>
            <p className="wed-section-subtitle">
              Direct artist fees with complete technical soundcheck coordination and zero hidden middleman markups.
            </p>
          </div>

          <div className="wed-packages-grid">
            {initialPackages.map((pkg) => (
              <article
                key={pkg.name}
                className={`wed-pkg-card ${pkg.isVip ? 'is-vip' : ''}`}
              >
                {pkg.isVip && (
                  <span className="wed-pkg-badge">
                    <Crown size={12} aria-hidden="true" />
                    <span>Most Booked</span>
                  </span>
                )}
                <h3 className="wed-pkg-name">{pkg.name}</h3>
                <p className="wed-pkg-tagline">{pkg.tagline}</p>
                <div className="wed-pkg-price">{pkg.price}</div>
                <ul className="wed-pkg-features">
                  {(pkg.features || []).map((feat) => (
                    <li key={feat}>
                      <Check size={16} className="wed-pkg-check" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={pkg.isVip ? 'wed-btn-coral' : 'wed-btn-glass'}
                  style={{ width: '100%' }}
                  onClick={() =>
                    openConciergeDrawer({
                      packageName: `${pkg.name} (${pkg.price})`,
                      budget: pkg.budgetMatch || '₹50,000 - ₹1,00,000',
                    })
                  }
                >
                  <span>Lock {pkg.name}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          6. SOCIAL PROOF & WEDDING CONCIERGE LEAD CAPTURE
         ==================================================================== */}
      <section ref={conciergeRef} id="wedding-concierge-form" className="wed-section" aria-labelledby="concierge-heading">
        <div className="wed-container">
          <div className="wed-section-head">
            <div>
              <span className="wed-eyebrow">
                <Star size={12} aria-hidden="true" />
                Trusted by Host Families
              </span>
              <h2 className="wed-section-title">
                Loved Across Palace &amp; Luxury Weddings
              </h2>
            </div>
          </div>

          <div className="wed-testimonials-grid">
            {initialTestimonials.map((item, idx) => (
              <article key={`${item.name}-${idx}`} className="wed-testi-card">
                <div className="wed-testi-stars" aria-label={`${item.stars || 5} out of 5 stars`}>
                  {Array.from({ length: item.stars || 5 }).map((_, sIdx) => (
                    <Star key={sIdx} size={15} fill="currentColor" aria-hidden="true" />
                  ))}
                </div>
                <p className="wed-testi-quote">&ldquo;{item.text}&rdquo;</p>
                <div className="wed-testi-author">{item.name}</div>
                <div className="wed-testi-meta">
                  {item.occasion || 'Verified Wedding Booking'} • {item.time || 'Verified Client'}
                </div>
              </article>
            ))}
          </div>

          <div className="wed-concierge-split">
            <div>
              <span className="wed-eyebrow">
                <Clock size={12} aria-hidden="true" />
                Dedicated Wedding Desk
              </span>
              <h2 id="concierge-heading" className="wed-section-title">
                Reserve Your Wedding Artists With Confidence
              </h2>
              <p className="wed-section-subtitle">
                Share your wedding city, dates, and ceremonies. Our senior artist director sends curated availability, live videos, and transparent direct pricing in under 10 minutes.
              </p>

              <ul className="wed-concierge-points">
                <li>
                  <ShieldCheck size={19} className="wed-point-icon" aria-hidden="true" />
                  <span>100% Artist Arrival Guarantee with verified standby backup</span>
                </li>
                <li>
                  <Users size={19} className="wed-point-icon" aria-hidden="true" />
                  <span>0% agency markup — direct artist &amp; sound rider pricing</span>
                </li>
                <li>
                  <Phone size={19} className="wed-point-icon" aria-hidden="true" />
                  <span>Direct WhatsApp coordination for multi-day destination weddings</span>
                </li>
              </ul>
            </div>

            <div>
              {submittedResult ? renderConfirmedBox() : renderFormFields('inline')}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SLIDE-OVER WEDDING CONCIERGE DRAWER
         ==================================================================== */}
      {drawerOpen && (
        <div
          className="wed-drawer-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="wed-drawer-panel">
            <div className="wed-drawer-head">
              <div>
                <span className="wed-eyebrow" style={{ marginBottom: 6 }}>
                  Wedding Concierge
                </span>
                <h2 id="drawer-title" className="wed-pkg-name" style={{ marginBottom: 0 }}>
                  Check Live Artist Availability
                </h2>
              </div>
              <button
                type="button"
                className="wed-drawer-close"
                aria-label="Close wedding concierge drawer"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {submittedResult ? renderConfirmedBox() : renderFormFields('drawer')}
          </div>
        </div>
      )}

      {/* Video Preview Modal */}
      <VideoModal
        isOpen={Boolean(activeVideo)}
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
      />
    </main>
  );
}
