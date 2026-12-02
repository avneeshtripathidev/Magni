"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Sparkles,
  Star,
  MapPin,
  Calendar,
  Play,
  ShieldCheck,
  Check,
  Phone,
  Heart,
  X,
  Users,
  Music,
  Sliders,
  ArrowRight,
  Disc3,
} from 'lucide-react';
import VideoModal from '@/app/components/home/VideoModal';
import { bookingService } from '@/app/services/bookingService';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';
import '@/app/styles/components/HeroVideos.css';
import '@/app/styles/pages/WeddingsPage.css';

const CEREMONY_OPTIONS = [
  { id: 'all', label: 'All Wedding Ceremonies' },
  { id: 'mehendi', label: 'Haldi & Mehendi' },
  { id: 'sangeet', label: 'Sangeet & Cocktail' },
  { id: 'reception', label: 'Baraat & Varmala' },
  { id: 'sufi', label: 'Sufi & Reception' },
];

const WEDDING_CITIES = [
  'Delhi-NCR',
  'Jaipur',
  'Udaipur',
  'Mumbai',
  'Lucknow',
  'Patna / Bihar',
  'Goa',
  'Destination',
];

const RITUAL_EXPLORER_DATA = [
  {
    id: 'haldi',
    filterId: 'mehendi',
    estimatorId: 'haldi-folk',
    pillClass: 'haldi',
    dayLabel: 'Day 1 Afternoon',
    title: 'Haldi & Mehendi',
    shortTitle: 'Haldi & Mehendi Sundowner',
    photo: '/posters/haldi_mehendi_celebration.jpg',
    fallbackPhoto: '/posters/haldi_mehendi_original.webp',
    videoUrl: '/videos/house_party_acoustic.mp4',
    atmosphere:
      'Sunlit marigold courtyard, genda phool florals, fresh mogra fragrances, and joyful Maithili, Punjabi & Rajasthani folk warmth.',
    lineup: '2 Folk Vocalists + Dholak + Acoustic Guitarist + Compact Sound Tech',
    setlist: ['Din Shagna Da', 'Kesar Banna', 'London Thumakda', 'Madhaniyan'],
    priceRange: '₹25,000 – ₹65,000',
    defaultBudget: '₹25,000 - ₹65,000',
  },
  {
    id: 'sangeet',
    filterId: 'sangeet',
    estimatorId: 'sangeet-band-dj',
    pillClass: 'sangeet',
    dayLabel: 'Day 1 Night',
    title: 'Sangeet & Cocktail',
    shortTitle: 'Sangeet & Cocktail Night',
    photo: '/posters/wedding_sangeet_band.jpg',
    fallbackPhoto: '/posters/wedding_band_original.webp',
    videoUrl: '/videos/terrace_sundowner_jam.mp4',
    atmosphere:
      'Arena-grade stage lighting, family dancefloor transitions, and high-voltage retro-to-Bollywood medleys keeping every generation grooving.',
    lineup: 'Headline Bollywood Vocalist + 4-Piece Live Band + Pro DJ + Sound Engineer',
    setlist: ['Kesariya', 'Gallan Goodiyaan', 'Kala Chashma', 'Badtameez Dil'],
    priceRange: '₹55,000 – ₹1,45,000',
    defaultBudget: '₹65,000 - ₹1,50,000',
  },
  {
    id: 'varmala',
    filterId: 'reception',
    estimatorId: 'varmala-flute',
    pillClass: 'varmala',
    dayLabel: 'Day 2 Twilight',
    title: 'Baraat & Varmala',
    shortTitle: 'Baraat Dhol & Varmala Entry',
    photo: '/posters/farmhouse_cocktail_party.jpg',
    fallbackPhoto: '/posters/farmhouse_cocktail_original.webp',
    videoUrl: '/videos/terrace_sundowner_jam.mp4',
    atmosphere:
      'Roaring 4-Dhol Baraat procession melting into an ethereal twilight Varmala floral shower set to live Bansuri flute and Shehnai melodies.',
    lineup: '4 Punjabi Dhol Masters + Classical Bansuri Flutist / Shehnai + Saxophonist',
    setlist: ['Mangal Varmala Flute', 'Din Shagna Da (Sax)', 'Ranjha', 'Baraat Dhol Fusion'],
    priceRange: '₹22,000 – ₹58,000',
    defaultBudget: '₹25,000 - ₹65,000',
  },
  {
    id: 'sufi',
    filterId: 'sufi',
    estimatorId: 'reception-sufi',
    pillClass: 'sufi',
    dayLabel: 'Day 2 Gala',
    title: 'Sufi & Reception',
    shortTitle: 'Sufi Mehfil & Grand Reception',
    photo: '/posters/ghazal_sufi_night.jpg',
    fallbackPhoto: '/posters/ghazal_sufi_original.webp',
    videoUrl: '/videos/house_party_acoustic.mp4',
    atmosphere:
      'Candlelit palace courtyard ambience with hand-tufted velvet gaddis, soulful harmonium chords, tabla rhythms, and timeless Sufi Qawwali.',
    lineup: 'Master Sufi Vocalist + Harmonium + Tabla Duo + Qawwali Chorus',
    setlist: ['Chhap Tilak', 'Afreen Afreen', 'Kun Faya Kun', 'Dama Dam Mast Kalandar'],
    priceRange: '₹40,000 – ₹1,60,000',
    defaultBudget: '₹65,000 - ₹1,50,000',
  },
];

const VIBE_FILTERS = [
  'All',
  'Sufi & Qawwali',
  'Bollywood Live Bands',
  'Folk & Acoustic',
  'Varmala Instrumental',
  'Celebrity Acts',
];

const ESTIMATOR_CEREMONIES = [
  {
    id: 'haldi-folk',
    chipLabel: 'Haldi Folk Trio',
    label: 'Haldi Folk & Acoustic Trio',
    sub: 'Maithili / Rajasthani folk + guitar & dholak',
    price: 35000,
    defaultChecked: true,
  },
  {
    id: 'sangeet-band-dj',
    chipLabel: 'Sangeet Live Band + DJ',
    label: 'Sangeet Live Band + Pro DJ',
    sub: '5-piece Bollywood band + Pioneer DJ & stage rider',
    price: 85000,
    defaultChecked: true,
  },
  {
    id: 'varmala-flute',
    chipLabel: 'Varmala Flute & Sax',
    label: 'Varmala Flute & Saxophone Entry',
    sub: 'Live Bansuri flute & Shehnai bridal entry',
    price: 28000,
    defaultChecked: false,
  },
  {
    id: 'reception-sufi',
    chipLabel: 'Reception Sufi Ensemble',
    label: 'Reception Sufi & Qawwali Ensemble',
    sub: 'Master Sufi vocalist + harmonium & tabla',
    price: 65000,
    defaultChecked: true,
  },
];

const TRUST_PILLARS = [
  {
    id: 'commission',
    title: '0% Agency Commission',
    desc: 'Direct artist contracts with transparent ₹ pricing and zero middleman markups.',
    icon: 'crown',
  },
  {
    id: 'backup',
    title: '100% Backup Artist Guarantee',
    desc: 'Instant A-list replacement standby coverage if any travel or health emergency arises.',
    icon: 'shield',
  },
  {
    id: 'rider',
    title: 'Technical Rider & Sound Managed',
    desc: 'We coordinate consoles, wireless mics, and soundcheck schedules directly with your venue.',
    icon: 'music',
  },
  {
    id: 'pan-india',
    title: 'PAN-India & Destination Logistics',
    desc: 'Seamless artist travel and palace coordination across metros, Tier-2 cities, and Goa/Udaipur.',
    icon: 'map',
  },
];

const REAL_WEDDING_STORIES = [
  {
    title: 'Jaipur Palace 3-Day Shadi',
    couple: 'Ananya & Rohan Singhania',
    photo: '/posters/ghazal_sufi_night.jpg',
    quote:
      'From our sunlit Haldi folk duo to the candlelit Sufi Qawwali night at Rambagh Lawns, every artist arrived early for soundcheck and stole the show.',
    artists: 'Kabir Sufi Ensemble • 5-Piece Sangeet Band',
    guests: '420 Guests • Jaipur',
  },
  {
    title: 'Gurgaon Farmhouse Sangeet',
    couple: 'Sharma Family Celebration',
    photo: '/posters/wedding_sangeet_band.jpg',
    quote:
      'Zero agency confusion. We booked the exact Bollywood band whose live reel we loved, and the concierge synced stage audio with our decor team.',
    artists: 'Aarav Sharma Live • Pro Sangeet DJ',
    guests: '280 Guests • Delhi-NCR',
  },
  {
    title: 'Mumbai Grand Reception',
    couple: 'Mehta & Iyer Lakeside Gala',
    photo: '/posters/farmhouse_cocktail_party.jpg',
    quote:
      'The live Bansuri flute during Varmala gave everyone goosebumps, and the acoustic Mehendi singer kept both families singing along till sunset.',
    artists: 'Samarth Flute Trio • Aditi Acoustic',
    guests: '350 Guests • Mumbai',
  },
];

const MODAL_BUDGET_RANGES = [
  '₹25,000 - ₹65,000',
  '₹65,000 - ₹1,50,000',
  '₹1,50,000 - ₹3,00,000',
  '₹3,00,000+ (Multi-Day Royal Package)',
];

const HERO_STAGE_POSTER = '/posters/wedding_sangeet_band.jpg';
const DEFAULT_ARTIST_POSTERS = [
  '/posters/ghazal_sufi_night.jpg',
  '/posters/wedding_sangeet_band.jpg',
  '/posters/haldi_mehendi_celebration.jpg',
  '/posters/farmhouse_cocktail_party.jpg',
  '/posters/terrace_sundowner_jam.jpg',
  '/posters/house_party_acoustic.jpg',
];

function deriveBestForTags(artist) {
  const txt = `${artist?.category || ''} ${artist?.sub_category || ''} ${artist?.subCategory || ''} ${artist?.bio || ''}`.toLowerCase();
  const tags = [];
  if (/sufi|ghazal|qawwal/.test(txt)) tags.push('Sufi Night');
  if (/band|rock|bollywood/.test(txt)) tags.push('Sangeet Gala');
  if (/flute|instrumental|shehnai|sax/.test(txt)) tags.push('Varmala');
  if (/acoustic|singer|folk/.test(txt)) tags.push('Haldi & Mehendi');
  if (/dj|dhol/.test(txt)) tags.push('Cocktail & Baraat');
  if (tags.length === 0) tags.push('Sangeet Night', 'Reception');
  return tags.slice(0, 2);
}

function matchesArtistFilters(artist, ceremonyId, cityFilter, vibeFilter) {
  const text = `${artist?.category || ''} ${artist?.sub_category || ''} ${artist?.subCategory || ''} ${artist?.bio || ''} ${artist?.name || ''}`.toLowerCase();

  if (ceremonyId && ceremonyId !== 'all') {
    if (ceremonyId === 'sufi' && !/sufi|ghazal|qawwal|classical/.test(text)) return false;
    if (ceremonyId === 'mehendi' && !/singer|acoustic|folk|flute|unplugged|guitar/.test(text)) return false;
    if (ceremonyId === 'sangeet' && !/band|dj|bollywood|singer|rock|punjabi/.test(text)) return false;
    if (ceremonyId === 'reception' && !/flute|band|sufi|ghazal|dj|anchor|singer|dhol/.test(text)) return false;
  }

  if (cityFilter && cityFilter !== 'All' && cityFilter !== 'Destination') {
    const token = cityFilter.toLowerCase().split('/')[0].split('-')[0].trim();
    const loc = `${artist?.city || ''} ${artist?.state || ''}`.toLowerCase();
    if (token && !loc.includes(token)) return false;
  }

  if (vibeFilter && vibeFilter !== 'All') {
    if (vibeFilter === 'Sufi & Qawwali' && !/sufi|ghazal|qawwal/.test(text)) return false;
    if (vibeFilter === 'Bollywood Live Bands' && !/bollywood|band|rock|punjabi/.test(text)) return false;
    if (vibeFilter === 'Folk & Acoustic' && !/folk|acoustic|unplugged|guitar|singer/.test(text)) return false;
    if (vibeFilter === 'Varmala Instrumental' && !/flute|shehnai|instrumental|sax|violin/.test(text)) return false;
    if (vibeFilter === 'Celebrity Acts' && Number(artist?.price_min || 0) < 25000 && !/celebrity|headline/.test(text)) return false;
  }

  return true;
}

export default function WeddingsExperience({ initialArtists = [], stageReels = [] }) {
  // Interactive Hero Dock + Performers Filters
  const [selectedCeremony, setSelectedCeremony] = useState('all');
  const [selectedCity, setSelectedCity] = useState('Delhi-NCR');
  const [rosterCityFilter, setRosterCityFilter] = useState('All');
  const [selectedVibe, setSelectedVibe] = useState('All');
  const [weddingDate, setWeddingDate] = useState('');

  // Ritual Horizontal Explorer State
  const [activeRitualIndex, setActiveRitualIndex] = useState(0);
  const ritualTrackRef = useRef(null);

  // Shortlist + 2-Day Estimator + Video Modal
  const [shortlistedArtists, setShortlistedArtists] = useState([]);
  const [selectedCeremonies, setSelectedCeremonies] = useState(() =>
    ESTIMATOR_CEREMONIES.filter((c) => c.defaultChecked).map((c) => c.id)
  );
  const [activeVideo, setActiveVideo] = useState(null);

  // 2-Step Availability & WhatsApp Concierge Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState(1);
  const [modalCeremony, setModalCeremony] = useState('Sangeet & Cocktail');
  const [modalCity, setModalCity] = useState('Delhi-NCR');
  const [modalDate, setModalDate] = useState('');
  const [modalBudget, setModalBudget] = useState('₹65,000 - ₹1,50,000');
  const [modalArtist, setModalArtist] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState(null);

  const ritualSectionRef = useRef(null);
  const rosterRef = useRef(null);
  const estimatorRef = useRef(null);
  const storiesRef = useRef(null);

  const activeRitual = RITUAL_EXPLORER_DATA[activeRitualIndex] || RITUAL_EXPLORER_DATA[0];
  const heroReel = stageReels[0] || {
    title: 'Grand Sangeet Live Band Encore',
    poster: HERO_STAGE_POSTER,
    video_url: '/videos/terrace_sundowner_jam.mp4',
  };

  // Lock body scroll when 2-step modal is open
  useEffect(() => {
    if (!modalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [modalOpen]);

  // Auto-sync ritual preview panel when swiping horizontally on mobile
  const handleRitualTrackScroll = () => {
    const track = ritualTrackRef.current;
    if (!track) return;
    const cards = Array.from(track.children);
    if (cards.length === 0) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    cards.forEach((card, idx) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - trackCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeRitualIndex) {
      setActiveRitualIndex(closestIdx);
    }
  };

  const selectRitualCard = (index) => {
    setActiveRitualIndex(index);
    const track = ritualTrackRef.current;
    const card = track?.children?.[index];
    if (card && track && track.scrollWidth > track.clientWidth) {
      card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  // Filtered Verified Performers
  const filteredArtists = useMemo(() => {
    const matched = (initialArtists || []).filter((a) =>
      matchesArtistFilters(a, selectedCeremony, rosterCityFilter, selectedVibe)
    );
    return matched.slice(0, 6);
  }, [initialArtists, selectedCeremony, rosterCityFilter, selectedVibe]);

  // 2-Day Estimator Totals
  const estimatorTotals = useMemo(() => {
    const items = ESTIMATOR_CEREMONIES.filter((c) => selectedCeremonies.includes(c.id));
    const subtotal = items.reduce((acc, c) => acc + c.price, 0);
    const hasBundleDiscount = items.length >= 2;
    const discount = hasBundleDiscount ? Math.round(subtotal * 0.15) : 0;
    const total = subtotal - discount;
    return { items, subtotal, discount, total, hasBundleDiscount };
  }, [selectedCeremonies]);

  const customLineupWhatsAppHref = useMemo(() => {
    const selectedText =
      estimatorTotals.items.map((x) => `${x.label} (₹${x.price.toLocaleString('en-IN')})`).join(', ') ||
      'Full 2-Day Shadi Entertainment';
    const msg = `Hi Magnevents Wedding Curator! Looking for a custom wedding lineup in ${selectedCity}${weddingDate ? ` on ${weddingDate}` : ''}.\n\nSelected Functions: ${selectedText}\nEstimated Bundle Total: ₹${estimatorTotals.total.toLocaleString('en-IN')}${estimatorTotals.hasBundleDiscount ? ' (15% Multi-Function Bundle Applied)' : ''}. Please share verified artist reels & availability.`;
    return `https://wa.me/918076515257?text=${encodeURIComponent(msg)}`;
  }, [estimatorTotals, selectedCity, weddingDate]);

  const openQuickModal = ({
    ceremony = 'Sangeet & Cocktail',
    city = selectedCity,
    date = weddingDate,
    budget = '₹65,000 - ₹1,50,000',
    artistName = '',
  } = {}) => {
    setModalCeremony(ceremony);
    setModalCity(city);
    setModalDate(date);
    setModalBudget(budget);
    setModalArtist(artistName);
    setModalStep(1);
    setErrors({});
    setSubmittedBooking(null);
    setModalOpen(true);
  };

  const handleToggleShortlist = (artistName) => {
    setShortlistedArtists((prev) =>
      prev.includes(artistName) ? prev.filter((a) => a !== artistName) : [...prev, artistName]
    );
  };

  const handleToggleCeremonyEstimate = (id) => {
    setSelectedCeremonies((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddRitualToPlan = (ritual) => {
    if (ritual.estimatorId && !selectedCeremonies.includes(ritual.estimatorId)) {
      setSelectedCeremonies((prev) => [...prev, ritual.estimatorId]);
    }
    estimatorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleStep1Next = () => {
    const nextErr = {};
    if (!modalCity) nextErr.city = 'Choose your wedding city.';
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    setModalStep(2);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const nextErr = {};
    const cleanPhone = phone.replace(/\D/g, '');
    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErr.fullName = 'Please enter your name.';
    }
    if (cleanPhone.length < 10) {
      nextErr.phone = 'Enter a valid 10-digit WhatsApp number.';
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const shortlistSummary = [
        ...(modalArtist ? [modalArtist] : []),
        ...shortlistedArtists.filter((a) => a !== modalArtist),
      ].join(', ');

      const res = await bookingService.submitRequest({
        name: fullName.trim(),
        phone: cleanPhone,
        city: modalCity,
        location: modalCity,
        date: modalDate || 'Flexible Wedding Date',
        eventType: modalCeremony,
        budget: modalBudget,
        selectedArtist: shortlistSummary || null,
        category: 'Royal Indian Wedding Entertainment',
        formName: 'Royal Contemporary Shadi 2-Step Enquiry',
        formType: 'booking',
        sourceForm: 'weddings_royal_shadi_page',
        message: `Shadi Enquiry for ${modalCeremony} in ${modalCity} (${modalDate || 'Date TBD'}). Budget: ${modalBudget}.${shortlistSummary ? ` Shortlisted Artists: ${shortlistSummary}.` : ''}`,
      });

      setSubmittedBooking({
        referenceCode: res?.referenceCode,
        waUrl: res?.waUrl,
      });
    } catch {
      setErrors({ form: 'Could not submit inquiry. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="wed-editorial-root">
      {/* ====================================================================
          SECTION 1: DARK ROYAL HERO (#160A0D) WITH PICHWAI / JHAROKHA ACCENTS
         ==================================================================== */}
      <section className="wed-dark-hero" aria-label="Royal Indian Wedding Live Entertainment">
        {/* Subtle Pichwai Lotus & Jaipur Jharokha Arch Watermarks */}
        <div className="wed-hero-palace-bg" aria-hidden="true">
          <svg className="wed-hero-jaali-svg" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="wed-sabyasachi-jaali" width="88" height="88" patternUnits="userSpaceOnUse">
                <path
                  d="M44 6 C58 22 68 30 82 44 C68 58 58 66 44 82 C30 66 20 58 6 44 C20 30 30 22 44 6 Z"
                  fill="none"
                  stroke="#E6B85C"
                  strokeWidth="0.65"
                  strokeOpacity="0.28"
                />
                <circle cx="44" cy="44" r="2.2" fill="#E6B85C" fillOpacity="0.25" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#wed-sabyasachi-jaali)" />
          </svg>
          <div className="wed-hero-radial-gold" />
          <div className="wed-hero-radial-crimson" />
        </div>

        <div className="wed-container">
          {/* Compact Editorial Wedding Quick-Jump Bar (Preserves Global Nav Above) */}
          <div className="wed-editorial-ribbon">
            <div className="wed-ribbon-brand">
              <span className="wed-ribbon-serif">Magnevents</span>
              <span className="wed-ribbon-tag">Weddings Lookbook</span>
            </div>

            <div className="wed-ribbon-links">
              <button type="button" onClick={() => rosterRef.current?.scrollIntoView({ behavior: 'smooth' })}>
                Artists
              </button>
              <button type="button" onClick={() => ritualSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}>
                Ritual Packages
              </button>
              <button type="button" onClick={() => storiesRef.current?.scrollIntoView({ behavior: 'smooth' })}>
                Real Weddings
              </button>
              <button type="button" onClick={() => estimatorRef.current?.scrollIntoView({ behavior: 'smooth' })}>
                Pricing
              </button>
            </div>

            <div className="wed-ribbon-actions">
              <Link href="/ai-search" prefetch={false} className="wed-gold-outline-pill">
                <Sparkles size={13} aria-hidden="true" />
                <span>AI Artist Match</span>
              </Link>
              <button
                type="button"
                className="wed-coral-pill-btn"
                onClick={() => openQuickModal({ ceremony: 'Custom Wedding Lineup' })}
              >
                Get Free Lineup
              </button>
            </div>
          </div>

          {/* Split-Screen Editorial Hero (55% Left Copy + Search / 45% Right Jharokha Arch) */}
          <div className="wed-hero-split">
            <div className="wed-hero-left">
              <div className="wed-eyebrow-pill">
                <Sparkles size={13} aria-hidden="true" />
                <span>500+ VERIFIED WEDDING ARTISTS • 0% AGENCY COMMISSION</span>
              </div>

              <h1 className="wed-hero-title">
                Royal Live Music for Your{' '}
                <em className="wed-gold-italic">Grand Indian Shadi</em>
              </h1>

              <p className="wed-hero-sub">
                Curate sunlit Haldi folk ensembles, soulful Sufi Mehfils, high-voltage Sangeet bands, and Varmala flute symphonies—booked directly with transparent ₹ pricing.
              </p>

              {/* Unified Single-Row / Compact Mobile Search Dock (No Duplicate Filter Bars) */}
              <div className="wed-search-card" aria-label="Check wedding artist availability">
                <div className="wed-search-grid">
                  <label className="wed-search-field">
                    <span className="wed-field-micro-label">Select Ceremony</span>
                    <div className="wed-field-input-row">
                      <Music size={15} className="wed-field-icon" aria-hidden="true" />
                      <select
                        aria-label="Select Ceremony"
                        value={selectedCeremony}
                        onChange={(e) => setSelectedCeremony(e.target.value)}
                      >
                        {CEREMONY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="wed-search-field">
                    <span className="wed-field-micro-label">Wedding City</span>
                    <div className="wed-field-input-row">
                      <MapPin size={15} className="wed-field-icon" aria-hidden="true" />
                      <select
                        aria-label="Wedding City"
                        value={selectedCity}
                        onChange={(e) => {
                          setSelectedCity(e.target.value);
                          setRosterCityFilter(e.target.value);
                        }}
                      >
                        {WEDDING_CITIES.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="wed-search-field wed-search-date-field">
                    <span className="wed-field-micro-label">Wedding Date</span>
                    <div className="wed-field-input-row">
                      <Calendar size={15} className="wed-field-icon" aria-hidden="true" />
                      <input
                        type="date"
                        aria-label="Wedding Date"
                        min={new Date().toISOString().split('T')[0]}
                        value={weddingDate}
                        onChange={(e) => setWeddingDate(e.target.value)}
                        style={{ colorScheme: 'dark' }}
                      />
                    </div>
                  </label>

                  <button
                    type="button"
                    className="wed-coral-cta wed-search-submit"
                    onClick={() =>
                      openQuickModal({
                        ceremony:
                          CEREMONY_OPTIONS.find((c) => c.id === selectedCeremony)?.label ||
                          'All Wedding Ceremonies',
                        city: selectedCity,
                        date: weddingDate,
                      })
                    }
                  >
                    <span>Check Artist Availability →</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Ornate Jharokha Arch Photo Frame */}
            <div className="wed-hero-right">
              <div className="wed-hero-arch-frame">
                <Image
                  src={heroReel.poster || HERO_STAGE_POSTER}
                  alt="Live Indian Wedding Sangeet & Sufi Stage Performance"
                  fill
                  priority
                  sizes="(max-width: 768px) 92vw, 42vw"
                  className="wed-hero-arch-img"
                />
                <div className="wed-cinematic-vignette" aria-hidden="true" />

                <div className="wed-arch-floating-rating">
                  <Star size={14} fill="#E6B85C" color="#E6B85C" aria-hidden="true" />
                  <span>★ 4.9/5 Rated by 1,200+ Host Families</span>
                </div>

                <div className="wed-arch-bottom-overlay">
                  <span className="wed-arch-caption-tag">Live Royal Stage Showcase</span>
                  <h2 className="wed-arch-caption-title">{heroReel.title}</h2>
                  <button
                    type="button"
                    className="wed-preview-reel-btn"
                    onClick={() =>
                      setActiveVideo({
                        title: heroReel.title || 'Live Wedding Stage Preview',
                        url: heroReel.video_url || '/videos/terrace_sundowner_jam.mp4',
                        orientation: 'landscape',
                      })
                    }
                  >
                    <Play size={13} fill="currentColor" aria-hidden="true" />
                    <span>▶ Watch 15s Stage Preview</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 2: SIGNATURE SOUNDSCAPES FOR EVERY WEDDING RITUAL (#FAF5EE IVORY)
         ==================================================================== */}
      <section
        ref={ritualSectionRef}
        id="ritual-packages"
        className="wed-ivory-section"
        aria-labelledby="ritual-heading"
      >
        <div className="wed-container">
          <div className="wed-section-head-ivory">
            <div>
              <span className="wed-ivory-eyebrow">
                <Music size={12} aria-hidden="true" />
                Ceremony Lookbook &amp; Soundscapes
              </span>
              <h2 id="ritual-heading" className="wed-ivory-h2">
                Signature Soundscapes for Every{' '}
                <em className="wed-burgundy-italic">Wedding Ritual</em>
              </h2>
            </div>

            <div className="wed-swipe-meta-mobile">
              <span className="wed-swipe-hint">Swipe ceremonies →</span>
              <div className="wed-swipe-dots" aria-label="Select ritual slide">
                {RITUAL_EXPLORER_DATA.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`View ${r.title}`}
                    className={`wed-swipe-dot ${activeRitualIndex === i ? 'is-active' : ''}`}
                    onClick={() => selectRitualCard(i)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 4-Card Portrait Track: Horizontal Snap on Mobile (76vw + peek) / 4-Col Desktop */}
          <div
            ref={ritualTrackRef}
            onScroll={handleRitualTrackScroll}
            className="wed-ritual-track no-scrollbar"
            role="tablist"
            aria-label="Wedding ceremony rituals"
          >
            {RITUAL_EXPLORER_DATA.map((ritual, idx) => {
              const isActive = activeRitualIndex === idx;
              return (
                <button
                  key={ritual.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`wed-ritual-portrait-card ${isActive ? 'is-active' : ''}`}
                  onClick={() => selectRitualCard(idx)}
                >
                  <Image
                    src={ritual.photo}
                    alt={ritual.title}
                    fill
                    sizes="(max-width: 768px) 76vw, 24vw"
                    className="wed-ritual-card-img"
                  />
                  <div className="wed-cinematic-vignette" aria-hidden="true" />

                  <div className="wed-ritual-card-top">
                    <span className={`wed-ritual-day-badge is-${ritual.pillClass}`}>
                      {ritual.dayLabel}
                    </span>
                  </div>

                  <div className="wed-ritual-card-bottom">
                    <h3 className="wed-ritual-card-name">{ritual.title}</h3>
                    <span className="wed-ritual-card-fee">{ritual.priceRange}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Auto-Synced Interactive Ritual Experience Panel Directly Below Track */}
          <div className="wed-ivory-detail-panel">
            <div className="wed-ivory-panel-left">
              <div className="wed-panel-badge-row">
                <span className={`wed-ritual-day-badge is-${activeRitual.pillClass}`}>
                  {activeRitual.dayLabel}
                </span>
                <span className="wed-panel-price-tag">Starts {activeRitual.priceRange}</span>
              </div>

              <h3 className="wed-panel-title">{activeRitual.shortTitle}</h3>

              <div className="wed-panel-blocks">
                <div className="wed-panel-info-box">
                  <span className="wed-panel-label">Traditional Decor &amp; Atmosphere</span>
                  <p className="wed-panel-copy">{activeRitual.atmosphere}</p>
                </div>
                <div className="wed-panel-info-box">
                  <span className="wed-panel-label">Curated Musician Lineup</span>
                  <p className="wed-panel-copy">{activeRitual.lineup}</p>
                </div>
              </div>
            </div>

            <div className="wed-ivory-panel-right">
              <div>
                <span className="wed-panel-label">
                  <Disc3 size={12} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
                  Signature Song Setlist
                </span>
                <div className="wed-setlist-chips">
                  {activeRitual.setlist.map((song) => (
                    <span key={song} className="wed-setlist-chip">
                      ♪ {song}
                    </span>
                  ))}
                </div>
              </div>

              <div className="wed-panel-actions-row">
                <button
                  type="button"
                  className="wed-burgundy-outline-btn"
                  onClick={() =>
                    setActiveVideo({
                      title: `${activeRitual.shortTitle} — Live Stage Reel`,
                      url: activeRitual.videoUrl,
                      orientation: 'landscape',
                    })
                  }
                >
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                  <span>▶ Watch Stage Reel</span>
                </button>

                <button
                  type="button"
                  className="wed-coral-cta"
                  onClick={() => handleAddRitualToPlan(activeRitual)}
                >
                  <span>Add Ritual to My Plan →</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 3: FEATURED VERIFIED WEDDING PERFORMERS (#160A0D DARK)
         ==================================================================== */}
      <section
        ref={rosterRef}
        id="wedding-artists"
        className="wed-dark-section"
        aria-labelledby="performers-heading"
      >
        <div className="wed-container">
          <div className="wed-section-head-dark">
            <div>
              <span className="wed-eyebrow-pill" style={{ marginBottom: 12 }}>
                <Sparkles size={12} aria-hidden="true" />
                Curated Palace Roster
              </span>
              <h2 id="performers-heading" className="wed-dark-h2">
                Featured Verified{' '}
                <em className="wed-gold-italic">Wedding Performers</em>
              </h2>
            </div>

            <div className="wed-roster-right-meta">
              <span className="wed-swipe-hint-dark">Swipe performers →</span>
              {shortlistedArtists.length > 0 && (
                <button
                  type="button"
                  className="wed-coral-cta"
                  onClick={() => openQuickModal({ artistName: shortlistedArtists[0] })}
                >
                  Enquire Shortlist ({shortlistedArtists.length})
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Scrollable Vibe Filter Track */}
          <div className="wed-vibe-track no-scrollbar" aria-label="Filter performers by vibe">
            {VIBE_FILTERS.map((vibe) => (
              <button
                key={vibe}
                type="button"
                className={`wed-vibe-pill ${selectedVibe === vibe ? 'is-active' : ''}`}
                onClick={() => setSelectedVibe(vibe)}
              >
                {vibe}
              </button>
            ))}
            {rosterCityFilter !== 'All' && (
              <button
                type="button"
                className="wed-vibe-pill is-active"
                onClick={() => setRosterCityFilter('All')}
              >
                {rosterCityFilter} ✕
              </button>
            )}
          </div>

          {/* Horizontal Snap Artist Deck on Mobile (82vw) / 3-Col Grid on Desktop */}
          {filteredArtists.length > 0 ? (
            <div className="wed-artist-deck no-scrollbar">
              {filteredArtists.map((artist, idx) => {
                const displayName = formatArtistDisplayName(
                  artist.name,
                  artist.stage_name || artist.alias
                );
                const imgSrc =
                  artist.img ||
                  artist.image_url ||
                  artist.cover_image_url ||
                  artist.artist_images?.[0]?.image_url ||
                  DEFAULT_ARTIST_POSTERS[idx % DEFAULT_ARTIST_POSTERS.length];
                const ratingVal = Number(artist.rating || 5.0).toFixed(1);
                const weddingsCount = artist.successful_bookings || 42;
                const startFee = Number(artist.price_min || 35000);
                const bestFor = deriveBestForTags(artist);
                const isAdded = shortlistedArtists.includes(displayName);
                const slug = getCanonicalArtistSlug(artist);

                return (
                  <article key={artist.id || displayName} className="wed-artist-deck-card">
                    <div className="wed-artist-arch-media">
                      <Image
                        src={imgSrc}
                        alt={`${displayName} verified wedding artist`}
                        fill
                        sizes="(max-width: 768px) 82vw, 31vw"
                        className="wed-artist-arch-photo"
                      />
                      <div className="wed-cinematic-vignette" aria-hidden="true" />

                      <span className="wed-badge-verified">
                        <Check size={11} aria-hidden="true" />
                        <span>Verified Wedding Artist</span>
                      </span>

                      <span className="wed-badge-rating">
                        ★ {ratingVal} ({weddingsCount} Weddings)
                      </span>

                      <button
                        type="button"
                        className="wed-artist-reel-trigger"
                        onClick={() =>
                          setActiveVideo({
                            title: `${displayName} — Live Wedding Reel`,
                            url: stageReels[idx % stageReels.length]?.video_url || '/videos/terrace_sundowner_jam.mp4',
                            orientation: 'landscape',
                          })
                        }
                      >
                        <Play size={11} fill="currentColor" aria-hidden="true" />
                        <span>▶ Watch Stage Reel</span>
                      </button>
                    </div>

                    <div className="wed-artist-body">
                      <div className="wed-artist-title-row">
                        <div>
                          <h3 className="wed-artist-card-name">{displayName}</h3>
                          <p className="wed-artist-card-loc">
                            {artist.category || 'Wedding Live Act'} • {artist.city || 'Delhi-NCR'}
                          </p>
                        </div>
                        <Link href={`/artist/${slug}`} prefetch={false} className="wed-artist-profile-link">
                          Profile →
                        </Link>
                      </div>

                      <div className="wed-artist-tags-row">
                        {bestFor.map((tag) => (
                          <span key={tag} className="wed-artist-ceremony-tag">
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="wed-artist-fee-bar">
                        <span>Starting Fee</span>
                        <strong>Starts ₹{startFee.toLocaleString('en-IN')} / function</strong>
                      </div>

                      <div className="wed-artist-actions">
                        <button
                          type="button"
                          className="wed-coral-cta"
                          onClick={() =>
                            openQuickModal({
                              artistName: displayName,
                              ceremony: bestFor[0] || 'Sangeet & Cocktail',
                            })
                          }
                        >
                          Check Date
                        </button>
                        <button
                          type="button"
                          className={`wed-shortlist-pill ${isAdded ? 'is-added' : ''}`}
                          onClick={() => handleToggleShortlist(displayName)}
                        >
                          <Heart
                            size={14}
                            fill={isAdded ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          <span>{isAdded ? 'Shortlisted' : 'Shortlist'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="wed-dark-empty-panel">
              <h3>Touring Wedding Artists Available Across {rosterCityFilter}</h3>
              <p>Reset filters to explore celebrity &amp; pan-India touring bands available for your wedding dates.</p>
              <button
                type="button"
                className="wed-coral-cta"
                onClick={() => {
                  setSelectedCeremony('all');
                  setRosterCityFilter('All');
                  setSelectedVibe('All');
                }}
              >
                Show All Wedding Artists
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 4: 2-DAY SHADI LINEUP & BUDGET BUILDER (#FAF5EE IVORY)
         ==================================================================== */}
      <section
        ref={estimatorRef}
        id="pricing"
        className="wed-ivory-section"
        aria-labelledby="builder-heading"
      >
        <div className="wed-container">
          <div className="wed-section-head-ivory">
            <div>
              <span className="wed-ivory-eyebrow">
                <Sliders size={12} aria-hidden="true" />
                2-Day Shadi Lineup &amp; Budget Builder
              </span>
              <h2 id="builder-heading" className="wed-ivory-h2">
                Build Your Multi-Function{' '}
                <em className="wed-burgundy-italic">Wedding Lineup</em>
              </h2>
            </div>
          </div>

          {/* Horizontal Scrollable Ceremony Toggle Chips */}
          <div className="wed-builder-chips-track no-scrollbar" role="group" aria-label="Toggle wedding ceremonies">
            {ESTIMATOR_CEREMONIES.map((item) => {
              const isSelected = selectedCeremonies.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`wed-builder-chip ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleToggleCeremonyEstimate(item.id)}
                >
                  <span className="wed-builder-chip-check" aria-hidden="true">
                    {isSelected ? '✓' : '+'}
                  </span>
                  <span>{item.chipLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="wed-ivory-builder-grid">
            <div className="wed-builder-checklist">
              {ESTIMATOR_CEREMONIES.map((item) => {
                const isSelected = selectedCeremonies.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="switch"
                    aria-checked={isSelected}
                    className={`wed-builder-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleToggleCeremonyEstimate(item.id)}
                  >
                    <div className="wed-builder-row-left">
                      <span className="wed-builder-checkbox" aria-hidden="true">
                        {isSelected && <Check size={14} strokeWidth={3} />}
                      </span>
                      <div>
                        <strong>{item.label}</strong>
                        <span>{item.sub}</span>
                      </div>
                    </div>
                    <strong className="wed-builder-row-price">
                      ₹{item.price.toLocaleString('en-IN')}
                    </strong>
                  </button>
                );
              })}
            </div>

            <div className="wed-builder-summary-card">
              <div>
                <div className="wed-summary-badges">
                  {estimatorTotals.hasBundleDiscount && (
                    <span className="wed-bundle-badge">
                      15% Multi-Function Bundle Savings Applied
                    </span>
                  )}
                  <span className="wed-rider-badge">
                    Full Venue Sound &amp; Technical Rider Coordinated
                  </span>
                </div>

                <span className="wed-panel-label" style={{ marginTop: 14 }}>
                  Estimated Total Package (Direct Fee)
                </span>
                <div className="wed-builder-total">
                  ₹{estimatorTotals.total.toLocaleString('en-IN')}
                </div>
                {estimatorTotals.hasBundleDiscount && (
                  <p className="wed-builder-savings-line">
                    You save ₹{estimatorTotals.discount.toLocaleString('en-IN')} vs single-event bookings (Standard ₹{estimatorTotals.subtotal.toLocaleString('en-IN')})
                  </p>
                )}

                <ul className="wed-builder-selected-list">
                  {estimatorTotals.items.length > 0 ? (
                    estimatorTotals.items.map((x) => (
                      <li key={x.id}>
                        <Check size={13} color="#10B981" aria-hidden="true" />
                        <span>{x.label}</span>
                      </li>
                    ))
                  ) : (
                    <li>Select at least one ceremony above to calculate package pricing.</li>
                  )}
                </ul>
              </div>

              <div className="wed-builder-cta-stack">
                <a
                  href={customLineupWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wed-coral-cta"
                >
                  <Phone size={15} aria-hidden="true" />
                  <span>Get Custom Lineup on WhatsApp</span>
                </a>
                <button
                  type="button"
                  className="wed-burgundy-outline-btn"
                  onClick={() =>
                    openQuickModal({
                      ceremony:
                        estimatorTotals.items.map((x) => x.chipLabel).join(' + ') ||
                        'Full 2-Day Shadi Lineup',
                      budget: `₹${estimatorTotals.total.toLocaleString('en-IN')} (Est. Lineup)`,
                    })
                  }
                >
                  Lock Dates via Curator Form →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 5: "ZERO-STRESS SHADI" TRUST PILLARS (#160A0D DARK)
         ==================================================================== */}
      <section className="wed-dark-section" aria-labelledby="trust-heading">
        <div className="wed-container">
          <div className="wed-section-head-dark">
            <div>
              <span className="wed-eyebrow-pill" style={{ marginBottom: 12 }}>
                Zero-Stress Shadi Promise
              </span>
              <h2 id="trust-heading" className="wed-dark-h2">
                Engineered for Indian Wedding{' '}
                <em className="wed-gold-italic">Peace of Mind</em>
              </h2>
            </div>
            <span className="wed-swipe-hint-dark">Swipe promises →</span>
          </div>

          <div className="wed-trust-track no-scrollbar">
            {TRUST_PILLARS.map((item) => (
              <div key={item.id} className="wed-trust-glass-card">
                <div className="wed-trust-gold-icon" aria-hidden="true">
                  {item.icon === 'shield' ? (
                    <ShieldCheck size={20} />
                  ) : item.icon === 'music' ? (
                    <Music size={20} />
                  ) : item.icon === 'map' ? (
                    <MapPin size={20} />
                  ) : (
                    <Sparkles size={20} />
                  )}
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 6: REAL INDIAN WEDDINGS & FAMILY STORIES (#FAF5EE IVORY)
         ==================================================================== */}
      <section
        ref={storiesRef}
        id="real-weddings"
        className="wed-ivory-section"
        aria-labelledby="stories-heading"
      >
        <div className="wed-container">
          <div className="wed-section-head-ivory">
            <div>
              <span className="wed-ivory-eyebrow">
                <Users size={12} aria-hidden="true" />
                Real Family Celebrations
              </span>
              <h2 id="stories-heading" className="wed-ivory-h2">
                Real Indian Weddings &amp;{' '}
                <em className="wed-burgundy-italic">Host Stories</em>
              </h2>
            </div>
            <span className="wed-swipe-hint">Swipe stories →</span>
          </div>

          <div className="wed-stories-track no-scrollbar">
            {REAL_WEDDING_STORIES.map((story) => (
              <article key={story.title} className="wed-ivory-story-card">
                <div className="wed-story-photo-wrap">
                  <Image
                    src={story.photo}
                    alt={story.title}
                    fill
                    sizes="(max-width: 768px) 82vw, 31vw"
                    className="wed-story-photo"
                  />
                  <div className="wed-cinematic-vignette" aria-hidden="true" />
                  <span className="wed-story-guests-badge">{story.guests}</span>
                </div>

                <div className="wed-story-body">
                  <div className="wed-story-stars" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={13} fill="#D97706" color="#D97706" aria-hidden="true" />
                    ))}
                  </div>
                  <h3>{story.title}</h3>
                  <span className="wed-story-couple">{story.couple}</span>
                  <p>&ldquo;{story.quote}&rdquo;</p>
                  <div className="wed-story-footer">{story.artists}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          DESKTOP FLOATING CURATOR & MOBILE STICKY BAR (DOCKED AT bottom: 68px)
         ==================================================================== */}
      <button
        type="button"
        className="wed-floating-curator"
        onClick={() => openQuickModal()}
      >
        <span className="wed-pulse-dot" aria-hidden="true" />
        <span>Chat with Wedding Curator</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>

      <div className="wed-mobile-sticky-cta">
        <div>
          <strong>Royal Shadi Lineup</strong>
          <span>0% Commission • Direct Pricing</span>
        </div>
        <button
          type="button"
          className="wed-coral-cta"
          onClick={() => openQuickModal()}
        >
          Check Wedding Dates
        </button>
      </div>

      {/* ====================================================================
          2-STEP WEDDING AVAILABILITY & WHATSAPP CONCIERGE MODAL
         ==================================================================== */}
      {modalOpen && (
        <div
          className="wed-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wed-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="wed-modal-card">
            <div className="wed-modal-head">
              <div>
                <span className="wed-eyebrow-pill" style={{ marginBottom: 6 }}>
                  Magnevents Wedding Concierge
                </span>
                <h2 id="wed-modal-title" className="wed-modal-title">
                  {modalArtist ? `Check Date for ${modalArtist}` : 'Check Wedding Artist Availability'}
                </h2>
              </div>
              <button
                type="button"
                className="wed-modal-close"
                aria-label="Close wedding enquiry modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {!submittedBooking ? (
              <>
                <div className="wed-step-indicator">
                  <div className={`wed-step-pill ${modalStep === 1 ? 'is-active' : ''}`}>
                    Step 1: Ceremony &amp; City
                  </div>
                  <div className={`wed-step-pill ${modalStep === 2 ? 'is-active' : ''}`}>
                    Step 2: WhatsApp Details
                  </div>
                </div>

                {modalStep === 1 ? (
                  <div className="wed-form-stack">
                    <div className="wed-field">
                      <label htmlFor="m-ceremony">Ceremony / Lineup</label>
                      <input
                        id="m-ceremony"
                        className="wed-input"
                        value={modalCeremony}
                        onChange={(e) => setModalCeremony(e.target.value)}
                      />
                    </div>

                    <div className="wed-field">
                      <label htmlFor="m-city">Wedding City *</label>
                      <select
                        id="m-city"
                        className={`wed-input ${errors.city ? 'has-error' : ''}`}
                        value={modalCity}
                        onChange={(e) => setModalCity(e.target.value)}
                      >
                        {WEDDING_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      {errors.city && <span className="wed-err-msg">{errors.city}</span>}
                    </div>

                    <div className="wed-field">
                      <label htmlFor="m-date">Tentative Wedding Date</label>
                      <input
                        id="m-date"
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        className="wed-input"
                        value={modalDate}
                        onChange={(e) => setModalDate(e.target.value)}
                      />
                    </div>

                    <div className="wed-field">
                      <label htmlFor="m-budget">Estimated Budget Range</label>
                      <select
                        id="m-budget"
                        className="wed-input"
                        value={modalBudget}
                        onChange={(e) => setModalBudget(e.target.value)}
                      >
                        {MODAL_BUDGET_RANGES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                        {!MODAL_BUDGET_RANGES.includes(modalBudget) && (
                          <option value={modalBudget}>{modalBudget}</option>
                        )}
                      </select>
                    </div>

                    <button
                      type="button"
                      className="wed-coral-cta"
                      style={{ width: '100%', marginTop: 6 }}
                      onClick={handleStep1Next}
                    >
                      <span>Next: Contact Details →</span>
                    </button>
                  </div>
                ) : (
                  <form className="wed-form-stack" onSubmit={handleBookingSubmit} noValidate>
                    {errors.form && (
                      <span className="wed-err-msg" role="alert">
                        {errors.form}
                      </span>
                    )}
                    <div className="wed-field">
                      <label htmlFor="m-fullname">Host Full Name *</label>
                      <input
                        id="m-fullname"
                        type="text"
                        placeholder="e.g. Ananya & Rohan"
                        className={`wed-input ${errors.fullName ? 'has-error' : ''}`}
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                        }}
                      />
                      {errors.fullName && <span className="wed-err-msg">{errors.fullName}</span>}
                    </div>

                    <div className="wed-field">
                      <label htmlFor="m-phone">WhatsApp Mobile Number *</label>
                      <input
                        id="m-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="10-digit WhatsApp number"
                        className={`wed-input ${errors.phone ? 'has-error' : ''}`}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                          if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                        }}
                      />
                      {errors.phone && <span className="wed-err-msg">{errors.phone}</span>}
                    </div>

                    <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                      <button
                        type="button"
                        className="wed-modal-back-btn"
                        onClick={() => setModalStep(1)}
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="wed-coral-cta"
                        style={{ flex: 1 }}
                      >
                        <span>{submitting ? 'Sending...' : 'Confirm & Send Quotes →'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '12px 0' }} role="status">
                <ShieldCheck size={42} color="#E6B85C" style={{ margin: '0 auto 12px' }} />
                <h3 className="wed-modal-title">Wedding Enquiry Confirmed</h3>
                {submittedBooking.referenceCode && (
                  <p style={{ color: '#E6B85C', fontWeight: 800, margin: '8px 0' }}>
                    REF ID: {submittedBooking.referenceCode}
                  </p>
                )}
                <p style={{ color: '#DEC9C4', fontSize: 14, lineHeight: 1.55 }}>
                  Our Wedding Curator will WhatsApp verified artist videos &amp; availability for{' '}
                  <strong>{modalCity}</strong> to +91 {phone} within 10 minutes.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 18 }}>
                  {submittedBooking.waUrl && (
                    <a
                      href={submittedBooking.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wed-coral-cta"
                    >
                      <Phone size={15} aria-hidden="true" />
                      <span>Open WhatsApp Chat</span>
                    </a>
                  )}
                  <button
                    type="button"
                    className="wed-modal-back-btn"
                    onClick={() => setModalOpen(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Video Stage Preview Modal */}
      <VideoModal
        isOpen={Boolean(activeVideo)}
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
      />
    </main>
  );
}
