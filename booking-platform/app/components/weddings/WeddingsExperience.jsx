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
  Pause,
  ShieldCheck,
  Check,
  Phone,
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  Users,
  Music,
  Volume2,
  Sliders,
} from 'lucide-react';
import BrandMark from '@/app/components/common/BrandMark';
import VideoModal from '@/app/components/home/VideoModal';
import { bookingService } from '@/app/services/bookingService';
import { formatArtistDisplayName, getCanonicalArtistSlug } from '@/app/utils/nameFormatter';
import '@/app/styles/components/HeroVideos.css';
import '@/app/styles/pages/WeddingsPage.css';

const HERO_DOCK_TABS = [
  { id: 'all', label: 'All Shadi Ceremonies' },
  { id: 'mehendi', label: 'Haldi & Mehendi' },
  { id: 'sangeet', label: 'Sangeet & Cocktail' },
  { id: 'sufi', label: 'Sufi & Qawwali Mehfil' },
  { id: 'reception', label: 'Baraat, Varmala & Reception' },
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

const GENRE_DROPDOWN_ITEMS = [
  { label: 'Sufi & Qawwali Ensembles', vibe: 'Sufi', tab: 'sufi' },
  { label: 'Bollywood Sangeet Bands', vibe: 'High-Energy Bollywood', tab: 'sangeet' },
  { label: 'Haldi & Mehendi Folk Singers', vibe: 'Folk & Traditional', tab: 'mehendi' },
  { label: 'Acoustic & Cocktail Vocalists', vibe: 'Acoustic', tab: 'mehendi' },
  { label: 'Celebrity Wedding Performers', vibe: 'Celebrity', tab: 'sangeet' },
];

const RITUAL_EXPLORER_DATA = [
  {
    id: 'haldi',
    filterId: 'mehendi',
    pillClass: 'haldi',
    dayLabel: 'Day 1 Afternoon',
    title: 'Haldi & Mehendi',
    shortTitle: 'Haldi & Mehendi Sundowner',
    atmosphere:
      'Sun-drenched marigold courtyard, genda phool decor, fresh mogra fragrances, and joyful Maithili, Punjabi & Rajasthani folk choruses with live dholak.',
    lineup: '2 Folk / Unplugged Vocalists + Dholak Percussionist + Acoustic Guitarist + Compact Sound Tech',
    trackTitle: 'Kesar Banna — Acoustic Folk Medley',
    priceRange: '₹25,000 – ₹65,000',
    defaultBudget: '₹25,000 - ₹65,000',
    ragaNotes: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0], // Bhupali / Desh warm motif
  },
  {
    id: 'sangeet',
    filterId: 'sangeet',
    pillClass: 'sangeet',
    dayLabel: 'Day 1 Night',
    title: 'Sangeet & Cocktail',
    shortTitle: 'Sangeet & Cocktail Night',
    atmosphere:
      'Arena-grade concert stage lighting, family choreographed dancefloor transitions, and soaring retro-to-Bollywood mashups keeping every generation on their feet.',
    lineup: 'Headline Bollywood Vocalist + 4-Piece Live Band + Pro Wedding DJ + Stage Sound Engineer',
    trackTitle: 'Shadi Encore — Sangeet Live Band Groove',
    priceRange: '₹55,000 – ₹1,45,000',
    defaultBudget: '₹65,000 - ₹1,50,000',
    ragaNotes: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63],
  },
  {
    id: 'varmala',
    filterId: 'reception',
    pillClass: 'mehendi',
    dayLabel: 'Day 2 Twilight',
    title: 'Baraat & Varmala',
    shortTitle: 'Baraat Dhol & Varmala Entry',
    atmosphere:
      'Roaring 4-Dhol Baraat procession transitioning into an ethereal sunset Varmala floral shower set to live Bansuri flute and Shehnai serenades.',
    lineup: '2–4 Punjabi Dhol Masters + Classical Bansuri Flutist / Shehnai Player + Saxophone Fusion',
    trackTitle: 'Mangal Varmala — Flute & Shehnai Motif',
    priceRange: '₹22,000 – ₹58,000',
    defaultBudget: '₹25,000 - ₹65,000',
    ragaNotes: [293.66, 369.99, 440.0, 554.37, 587.33, 440.0, 369.99],
  },
  {
    id: 'sufi',
    filterId: 'sufi',
    pillClass: 'sufi',
    dayLabel: 'Day 2 Gala',
    title: 'Sufi & Reception',
    shortTitle: 'Sufi Mehfil & Grand Reception',
    atmosphere:
      'Candlelit palace courtyard ambience with hand-tufted velvet gaddis, reverberating harmonium chords, tabla rhythms, and timeless Sufi Kalam & Ghazals.',
    lineup: 'Master Sufi Vocalist + Harmonium + Tabla / Dholak Duo + Backing Qawwali Chorus',
    trackTitle: 'Chaap Tilak — Candlelit Sufi Harmonium Drone',
    priceRange: '₹40,000 – ₹1,60,000',
    defaultBudget: '₹65,000 - ₹1,50,000',
    ragaNotes: [246.94, 293.66, 369.99, 440.0, 493.88, 369.99, 293.66], // Yaman / Sufi drone
  },
];

const VIBE_TAGS = [
  'All',
  'Sufi',
  'Acoustic',
  'High-Energy Bollywood',
  'Celebrity',
  'Folk & Traditional',
];

const ESTIMATOR_CEREMONIES = [
  {
    id: 'haldi-folk',
    label: 'Haldi Folk & Acoustic Duo',
    sub: 'Maithili/Rajasthani folk + guitar & dholak',
    price: 35000,
    defaultChecked: true,
  },
  {
    id: 'sangeet-band-dj',
    label: 'Sangeet Live Band + Pro DJ',
    sub: '5-piece Bollywood band + Pioneer DJ & dhol',
    price: 85000,
    defaultChecked: true,
  },
  {
    id: 'varmala-flute',
    label: 'Varmala Flute / Saxophone Entry',
    sub: 'Live Bansuri flute & Shehnai bridal entry',
    price: 28000,
    defaultChecked: false,
  },
  {
    id: 'reception-sufi',
    label: 'Reception Sufi & Qawwali Ensemble',
    sub: 'Master Sufi vocalist + harmonium & tabla',
    price: 65000,
    defaultChecked: true,
  },
];

const REAL_WEDDING_STORIES = [
  {
    title: "Rohan & Ananya's 3-Day Jaipur Palace Wedding",
    quote:
      'From our sunlit Haldi folk duo to the candlelit Sufi Qawwali night at Rambagh Lawns, every artist arrived early for soundcheck and stole the show.',
    artists: 'Kabir Sufi Ensemble • Rohan Live Band',
    guests: '420 Guests • Jaipur',
  },
  {
    title: 'Sharma Family Sangeet Night, Gurgaon',
    quote:
      'Zero middleman confusion. We booked the exact band whose reel we loved, and the coordinator aligned the stage mixer directly with our decor team.',
    artists: 'Aarav Sharma Live • DJ Karan',
    guests: '280 Guests • Delhi-NCR',
  },
  {
    title: 'Mehta & Iyer Udaipur Lakeside Wedding',
    quote:
      'The live Bansuri flute during Varmala gave everyone goosebumps, and the acoustic Mehendi singer kept both families singing along all afternoon.',
    artists: 'Samarth Flute Trio • Aditi Acoustic',
    guests: '310 Guests • Udaipur',
  },
];

const MODAL_BUDGET_RANGES = [
  '₹25,000 - ₹65,000',
  '₹65,000 - ₹1,50,000',
  '₹1,50,000 - ₹3,00,000',
  '₹3,00,000+ (Multi-Day Royal Package)',
];

const DEFAULT_POSTER =
  'https://pub-1802bb19214743ffa99aa227f25e7ede.r2.dev/assets/lux-wedding-celebration.webp';

function deriveBestForTags(artist) {
  const txt = `${artist?.category || ''} ${artist?.sub_category || ''} ${artist?.subCategory || ''} ${artist?.bio || ''}`.toLowerCase();
  const tags = [];
  if (/sufi|ghazal|qawwal/.test(txt)) tags.push('Sufi Night');
  if (/band|rock|bollywood/.test(txt)) tags.push('Sangeet Gala');
  if (/flute|instrumental|shehnai/.test(txt)) tags.push('Varmala');
  if (/acoustic|singer|folk/.test(txt)) tags.push('Mehendi');
  if (/dj|dhol/.test(txt)) tags.push('Cocktail & Baraat');
  if (tags.length === 0) tags.push('Sangeet Night', 'Reception');
  return tags.slice(0, 2);
}

function matchesArtistFilters(artist, ceremonyTab, cityFilter, vibeTag) {
  const text = `${artist?.category || ''} ${artist?.sub_category || ''} ${artist?.subCategory || ''} ${artist?.bio || ''} ${artist?.name || ''}`.toLowerCase();

  if (ceremonyTab && ceremonyTab !== 'all') {
    if (ceremonyTab === 'sufi' && !/sufi|ghazal|qawwal|classical/.test(text)) return false;
    if (ceremonyTab === 'mehendi' && !/singer|acoustic|folk|flute|unplugged|guitar/.test(text)) return false;
    if (ceremonyTab === 'sangeet' && !/band|dj|bollywood|singer|rock|punjabi/.test(text)) return false;
    if (ceremonyTab === 'reception' && !/flute|band|sufi|ghazal|dj|anchor|singer/.test(text)) return false;
  }

  if (cityFilter && cityFilter !== 'All' && cityFilter !== 'Destination') {
    const token = cityFilter.toLowerCase().split('/')[0].split('-')[0].trim();
    const loc = `${artist?.city || ''} ${artist?.state || ''}`.toLowerCase();
    if (token && !loc.includes(token)) return false;
  }

  if (vibeTag && vibeTag !== 'All') {
    if (vibeTag === 'Sufi' && !/sufi|ghazal|qawwal/.test(text)) return false;
    if (vibeTag === 'Acoustic' && !/acoustic|unplugged|guitar|flute/.test(text)) return false;
    if (vibeTag === 'High-Energy Bollywood' && !/bollywood|band|dj|punjabi|rock/.test(text)) return false;
    if (vibeTag === 'Celebrity' && Number(artist?.price_min || 0) < 25000 && !/celebrity|headline/.test(text)) return false;
    if (vibeTag === 'Folk & Traditional' && !/folk|sufi|flute|classical|bhajan|qawwal/.test(text)) return false;
  }

  return true;
}

export default function WeddingsExperience({ initialArtists = [], stageReels = [] }) {
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive Filters (Hero Dock + Roster Vibe)
  const [activeCeremonyTab, setActiveCeremonyTab] = useState('all');
  const [selectedCity, setSelectedCity] = useState('Delhi-NCR');
  const [rosterCityFilter, setRosterCityFilter] = useState('All');
  const [selectedVibeTag, setSelectedVibeTag] = useState('All');
  const [weddingDate, setWeddingDate] = useState('');

  // Section 3: Ritual Explorer + Web Audio API Preview State
  const [activeRitualId, setActiveRitualId] = useState('haldi');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioCtxRef = useRef(null);
  const audioIntervalRef = useRef(null);

  // Section 4: Shortlist & Video Modal
  const [shortlistedArtists, setShortlistedArtists] = useState([]);
  const [shortlistedRituals, setShortlistedRituals] = useState([]);
  const [activeVideo, setActiveVideo] = useState(null);

  // Section 5: 2-Day Shadi Lineup Estimator
  const [selectedCeremonies, setSelectedCeremonies] = useState(() =>
    ESTIMATOR_CEREMONIES.filter((c) => c.defaultChecked).map((c) => c.id)
  );

  // Section 8: 2-Step Dark-Gold Quick Enquiry Modal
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

  const rosterRef = useRef(null);
  const estimatorRef = useRef(null);
  const storiesRef = useRef(null);
  const dropdownRef = useRef(null);

  const activeRitual = useMemo(
    () => RITUAL_EXPLORER_DATA.find((r) => r.id === activeRitualId) || RITUAL_EXPLORER_DATA[0],
    [activeRitualId]
  );

  // Clean up Web Audio API on unmount
  const stopAmbientAudio = () => {
    if (audioIntervalRef.current) {
      clearInterval(audioIntervalRef.current);
      audioIntervalRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlayingAudio(false);
  };

  useEffect(() => {
    return () => {
      if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setGenreDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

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

  // Web Audio API Synthesized Indian Raga / Acoustic Tone Preview
  const toggleRitualAudio = () => {
    if (isPlayingAudio) {
      stopAmbientAudio();
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const notes = activeRitual.ragaNotes || [261.63, 329.63, 392.0, 440.0];
      let noteIdx = 0;

      const playTone = (freq, duration = 0.72) => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 1.5, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        harmonic.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        harmonic.start(now);
        osc.stop(now + duration + 0.05);
        harmonic.stop(now + duration + 0.05);
      };

      playTone(notes[0]);
      audioIntervalRef.current = setInterval(() => {
        noteIdx = (noteIdx + 1) % notes.length;
        playTone(notes[noteIdx]);
      }, 620);

      setIsPlayingAudio(true);
    } catch {
      setIsPlayingAudio(false);
    }
  };

  // Switch ritual stops previous tone cleanly
  const handleSelectRitual = (ritual) => {
    if (isPlayingAudio) stopAmbientAudio();
    setActiveRitualId(ritual.id);
    setActiveCeremonyTab(ritual.filterId);
  };

  // Filtered Verified Performers
  const filteredArtists = useMemo(() => {
    const matched = (initialArtists || []).filter((a) =>
      matchesArtistFilters(a, activeCeremonyTab, rosterCityFilter, selectedVibeTag)
    );
    return matched.slice(0, 6);
  }, [initialArtists, activeCeremonyTab, rosterCityFilter, selectedVibeTag]);

  // 2-Day Estimator Calculation
  const estimatorTotals = useMemo(() => {
    const items = ESTIMATOR_CEREMONIES.filter((c) => selectedCeremonies.includes(c.id));
    const subtotal = items.reduce((acc, c) => acc + c.price, 0);
    const hasBundleDiscount = items.length >= 2;
    const discount = hasBundleDiscount ? Math.round(subtotal * 0.15) : 0;
    const total = subtotal - discount;
    return { items, subtotal, discount, total, hasBundleDiscount };
  }, [selectedCeremonies]);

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
      prev.includes(artistName) ? prev.filter((x) => x !== artistName) : [...prev, artistName]
    );
  };

  const handleToggleCeremonyEstimate = (id) => {
    setSelectedCeremonies((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
      const ritualSummary = shortlistedRituals.join(', ');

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
        message: `Shadi Enquiry for ${modalCeremony} in ${modalCity} (${modalDate || 'Date TBD'}). Budget: ${modalBudget}.${shortlistSummary ? ` Shortlisted Artists: ${shortlistSummary}.` : ''}${ritualSummary ? ` Rituals: ${ritualSummary}.` : ''}`,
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
    <div className="wed-page">
      {/* ====================================================================
          4% SACRED MANDALA & LOTUS ROTATING BACKGROUND WATERMARK
         ==================================================================== */}
      <div className="wed-mandala-backdrop" aria-hidden="true">
        <div className="wed-mandala-watermark">
          <svg viewBox="0 0 400 400" fill="none" className="wed-mandala-spin">
            <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="200" cy="200" r="154" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="200" cy="200" r="112" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 5" />
            <circle cx="200" cy="200" r="70" stroke="currentColor" strokeWidth="1.2" />
            {Array.from({ length: 16 }).map((_, idx) => (
              <g key={idx} transform={`rotate(${idx * 22.5} 200 200)`}>
                <path
                  d="M200 18 C214 54 214 88 200 116 C186 88 186 54 200 18 Z"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <circle cx="200" cy="30" r="3" fill="currentColor" />
              </g>
            ))}
          </svg>
        </div>

        <svg viewBox="0 0 320 320" fill="none" className="wed-mandala-watermark-lower">
          <circle cx="160" cy="160" r="148" stroke="currentColor" strokeWidth="1" strokeDasharray="5 7" />
          <circle cx="160" cy="160" r="106" stroke="currentColor" strokeWidth="1" />
          {Array.from({ length: 12 }).map((_, idx) => (
            <path
              key={idx}
              transform={`rotate(${idx * 30} 160 160)`}
              d="M160 22 C170 52 170 84 160 110 C150 84 150 52 160 22 Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          ))}
        </svg>
      </div>

      {/* ====================================================================
          SECTION 1: STICKY GLASSMORPHISM NAVIGATION BAR
         ==================================================================== */}
      <header className="wed-nav-wrap">
        <div className="wed-nav-inner">
          <Link href="/" className="wed-nav-left" aria-label="Magnevents Weddings Home">
            <div className="wed-nav-brand-row">
              <BrandMark size="md" light={false} />
              <span className="wed-weddings-badge">Weddings</span>
            </div>
          </Link>

          <nav className="wed-nav-center" aria-label="Wedding page navigation">
            <Link href="/" className="wed-nav-link">
              Home
            </Link>

            <div className="wed-nav-dropdown-wrap" ref={dropdownRef}>
              <button
                type="button"
                className="wed-nav-link"
                aria-expanded={genreDropdownOpen}
                onClick={() => setGenreDropdownOpen((v) => !v)}
              >
                <span>Artists</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {genreDropdownOpen && (
                <div className="wed-nav-dropdown" role="menu">
                  {GENRE_DROPDOWN_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      className="wed-nav-dropdown-item"
                      onClick={() => {
                        setGenreDropdownOpen(false);
                        setActiveCeremonyTab(item.tab);
                        setSelectedVibeTag(item.vibe);
                        rosterRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                  <Link href="/artists" className="wed-nav-dropdown-item" style={{ textDecoration: 'none' }}>
                    View Full Artist Directory →
                  </Link>
                </div>
              )}
            </div>

            <Link href="/ai-search" className="wed-ai-pill-btn">
              <Sparkles size={14} aria-hidden="true" />
              <span>AI Artist Match</span>
            </Link>

            <button
              type="button"
              className="wed-nav-link"
              onClick={() => estimatorRef.current?.scrollIntoView({ behavior: 'smooth' })}
            >
              Pricing
            </button>

            <button
              type="button"
              className="wed-nav-link"
              onClick={() => storiesRef.current?.scrollIntoView({ behavior: 'smooth' })}
            >
              Real Weddings
            </button>
          </nav>

          <div className="wed-nav-right">
            <button
              type="button"
              className="wed-ghost-btn"
              onClick={() => openQuickModal()}
            >
              Contact Us
            </button>
            <a
              href="https://artists.magnevents.in/register"
              className="wed-coral-btn wed-coral-pill"
            >
              Are you an Artist?
            </a>
            <button
              type="button"
              className="wed-mobile-menu-toggle"
              aria-label="Toggle wedding navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="wed-mobile-drawer">
            <Link href="/" className="wed-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Home
            </Link>
            <Link href="/artists" className="wed-nav-link" onClick={() => setMobileMenuOpen(false)}>
              All Artists Directory
            </Link>
            <Link href="/ai-search" className="wed-ai-pill-btn" onClick={() => setMobileMenuOpen(false)}>
              <Sparkles size={14} aria-hidden="true" />
              <span>AI Artist Match</span>
            </Link>
            <button
              type="button"
              className="wed-nav-link"
              onClick={() => {
                setMobileMenuOpen(false);
                estimatorRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              2-Day Pricing Estimator
            </button>
            <button
              type="button"
              className="wed-coral-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                openQuickModal();
              }}
            >
              Contact Wedding Curator
            </button>
          </div>
        )}
      </header>

      {/* ====================================================================
          SECTION 2: CINEMATIC HERO + TORAN GARLAND + STAGE BENTO + DOCK
         ==================================================================== */}
      <section className="wed-hero" aria-label="Royal Indian Wedding Entertainment">
        {/* Delicate Marigold & Brass Bell Toran Garland SVG */}
        <div className="wed-toran-strip" aria-hidden="true">
          <svg viewBox="0 0 1140 48" fill="none" className="wed-toran-svg">
            <path
              d="M12 8 Q102 36 190 10 Q285 36 380 10 Q475 36 570 10 Q665 36 760 10 Q855 36 950 10 Q1045 36 1128 8"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />
            {[102, 285, 475, 665, 855, 1045].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="24" r="4.5" fill="#F59E0B" fillOpacity="0.82" />
                <path d={`M${cx - 3.5} 30 L${cx + 3.5} 30 L${cx + 5} 37 L${cx - 5} 37 Z`} fill="currentColor" fillOpacity="0.78" />
                <circle cx={cx} cy="39" r="1.5" fill="#E85D56" />
              </g>
            ))}
            {[190, 380, 570, 760, 950].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="11" r="4" fill="currentColor" />
                <circle cx={cx} cy="19" r="2.2" fill="#E85D56" />
              </g>
            ))}
          </svg>
        </div>

        <div className="wed-container">
          <div className="wed-hero-grid">
            <div>
              <div className="wed-eyebrow-pill">
                <Sparkles size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>Wedding &amp; Sangeet Special • 500+ Verified Indian Artists • 0% Commission</span>
              </div>

              <h1 className="wed-hero-h1">
                Royal Live Music for Your{' '}
                <em className="wed-gold-text">Grand Indian Wedding</em>
              </h1>

              <p className="wed-hero-sub">
                From sunlit Haldi-Mehendi folk &amp; acoustic sets to candlelit Sufi Mehfils, roaring Baraat dhol ensembles, and Varmala flute symphonies—book verified artists directly.
              </p>

              <div className="wed-hero-stats-inline">
                <span className="wed-mini-stat-pill">
                  <Star size={14} fill="#E8B954" color="#E8B954" aria-hidden="true" />
                  <span>★ 4.9/5 Rated by 1,200+ Families</span>
                </span>
                <span className="wed-mini-stat-pill">
                  <ShieldCheck size={14} color="#10B981" aria-hidden="true" />
                  <span>100% Backup Artist Guarantee</span>
                </span>
                <span className="wed-mini-stat-pill">
                  <Check size={14} color="#E8B954" aria-hidden="true" />
                  <span>Direct Artist Pricing</span>
                </span>
              </div>
            </div>

            {/* Asymmetric Visual Bento Stage Preview */}
            <div className="wed-stage-bento">
              {stageReels.slice(0, 3).map((reel, idx) => (
                <div
                  key={reel.id}
                  role="button"
                  tabIndex={0}
                  className={`wed-bento-photo-card ${idx === 0 ? 'is-tall' : ''}`}
                  onClick={() =>
                    setActiveVideo({
                      title: reel.title,
                      url: reel.video_url,
                      orientation: 'landscape',
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveVideo({
                        title: reel.title,
                        url: reel.video_url,
                        orientation: 'landscape',
                      });
                    }
                  }}
                >
                  <Image
                    src={reel.poster || DEFAULT_POSTER}
                    alt={reel.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 28vw"
                  />
                  <div className="wed-bento-scrim" aria-hidden="true" />
                  <span className="wed-bento-play-chip">
                    <Play size={11} fill="currentColor" aria-hidden="true" />
                    <span>Live Reel</span>
                  </span>
                  <div className="wed-bento-caption">
                    <span className="wed-bento-caption-tag">{reel.category}</span>
                    <h3>{reel.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Floating Search & Filter Dock */}
          <div className="wed-search-dock" aria-label="Search and filter wedding ceremonies">
            <div className="wed-dock-tabs" role="tablist" aria-label="Wedding ceremony tabs">
              {HERO_DOCK_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCeremonyTab === tab.id}
                  className={`wed-dock-tab ${activeCeremonyTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveCeremonyTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="wed-dock-inputs">
              <div className="wed-dock-field">
                <MapPin size={17} aria-hidden="true" />
                <label htmlFor="dock-wedding-city" className="sr-only">
                  Select Wedding City
                </label>
                <select
                  id="dock-wedding-city"
                  className="wed-dock-control"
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

              <div className="wed-dock-field">
                <Calendar size={17} aria-hidden="true" />
                <label htmlFor="dock-wedding-date" className="sr-only">
                  Select Wedding Date
                </label>
                <input
                  id="dock-wedding-date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  className="wed-dock-control"
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              <button
                type="button"
                className="wed-coral-btn"
                onClick={() =>
                  openQuickModal({
                    ceremony:
                      HERO_DOCK_TABS.find((t) => t.id === activeCeremonyTab)?.label ||
                      'Sangeet & Cocktail',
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
      </section>

      {/* ====================================================================
          SECTION 3: SIGNATURE SOUNDSCAPES FOR EVERY WEDDING RITUAL
         ==================================================================== */}
      <section className="wed-section wed-section-espresso" aria-labelledby="soundscapes-heading">
        <div className="wed-container">
          <div className="wed-sec-head">
            <div>
              <span className="wed-sec-eyebrow">
                <Music size={12} aria-hidden="true" />
                Interactive Ceremony Explorer
              </span>
              <h2 id="soundscapes-heading" className="wed-sec-title">
                Signature Soundscapes for Every <span className="wed-gold-text">Wedding Ritual</span>
              </h2>
              <p className="wed-sec-sub">
                Select any ritual pillar below to explore traditional decor vibes, curated artist lineups, and preview its live soundscape.
              </p>
            </div>
          </div>

          <div className="wed-ritual-grid" role="tablist" aria-label="4-Pillar Wedding Ritual Switcher">
            {RITUAL_EXPLORER_DATA.map((ritual) => (
              <button
                key={ritual.id}
                type="button"
                role="tab"
                aria-selected={activeRitualId === ritual.id}
                className={`wed-ritual-pill-card ${activeRitualId === ritual.id ? 'is-active' : ''}`}
                onClick={() => handleSelectRitual(ritual)}
              >
                <span className={`wed-ceremony-tag ${ritual.pillClass}`}>
                  {ritual.dayLabel}
                </span>
                <h3 className="wed-ritual-card-title">{ritual.title}</h3>
                <span className="wed-ritual-card-price">{ritual.priceRange}</span>
              </button>
            ))}
          </div>

          {/* Dynamic Ritual Experience Preview Panel */}
          <div className="wed-ritual-preview-panel">
            <div>
              <span className={`wed-ceremony-tag ${activeRitual.pillClass}`}>
                {activeRitual.dayLabel} Experience Preview
              </span>
              <h3 className="wed-sec-title" style={{ fontSize: 28, marginBottom: 16 }}>
                {activeRitual.shortTitle}
              </h3>

              <div className="wed-ritual-detail-block">
                <span className="wed-ritual-detail-label">
                  Traditional Atmosphere &amp; Decor Vibe
                </span>
                <p className="wed-ritual-detail-text">{activeRitual.atmosphere}</p>
              </div>

              <div className="wed-ritual-detail-block">
                <span className="wed-ritual-detail-label">Recommended Lineup</span>
                <p className="wed-ritual-detail-text">{activeRitual.lineup}</p>
              </div>
            </div>

            <div className="wed-audio-player-box">
              <div>
                <span className="wed-ritual-detail-label">
                  <Volume2 size={12} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                  Listen to Ritual Vibe
                </span>
                <h4 className="wed-artist-name" style={{ fontSize: 20 }}>
                  {activeRitual.trackTitle}
                </h4>
                <p className="wed-artist-sub" style={{ marginBottom: 0 }}>
                  Ambient acoustic chord preview synthesized live via Web Audio
                </p>
              </div>

              <div className="wed-audio-controls-row">
                <button
                  type="button"
                  className="wed-audio-play-btn"
                  aria-label={isPlayingAudio ? 'Pause ritual preview audio' : 'Play ritual preview audio'}
                  onClick={toggleRitualAudio}
                >
                  {isPlayingAudio ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                </button>

                <div className={`wed-waveform ${isPlayingAudio ? 'is-playing' : ''}`} aria-hidden="true">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <span key={i} className="wed-wave-bar" />
                  ))}
                </div>
              </div>

              <div className="wed-ritual-price-footer">
                <div>
                  <span className="wed-ritual-detail-label">Starting Package Range</span>
                  <strong className="wed-gold-text" style={{ fontSize: 22 }}>
                    {activeRitual.priceRange}
                  </strong>
                </div>

                <button
                  type="button"
                  className="wed-coral-btn"
                  onClick={() => {
                    if (!shortlistedRituals.includes(activeRitual.shortTitle)) {
                      setShortlistedRituals((prev) => [...prev, activeRitual.shortTitle]);
                    }
                    openQuickModal({
                      ceremony: activeRitual.shortTitle,
                      budget: activeRitual.defaultBudget,
                    });
                  }}
                >
                  <span>Shortlist for This Ritual</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 4: FEATURED VERIFIED WEDDING PERFORMERS (JHAROKHA GRID)
         ==================================================================== */}
      <section ref={rosterRef} id="wedding-roster" className="wed-section" aria-labelledby="performers-heading">
        <div className="wed-container">
          <div className="wed-sec-head">
            <div>
              <span className="wed-sec-eyebrow">
                <Sparkles size={12} aria-hidden="true" />
                Jharokha-Curated Roster
              </span>
              <h2 id="performers-heading" className="wed-sec-title">
                Featured Verified <span className="wed-gold-text">Wedding Performers</span>
              </h2>
              <p className="wed-sec-sub">
                Direct artist contracts across Sufi Mehfil, Bollywood Sangeet bands, acoustic Mehendi vocalists, and Varmala instrumentalists.
              </p>
            </div>

            {shortlistedArtists.length > 0 && (
              <button
                type="button"
                className="wed-coral-btn"
                onClick={() => openQuickModal({ artistName: shortlistedArtists[0] })}
              >
                <span>Enquire Shortlisted ({shortlistedArtists.length})</span>
              </button>
            )}
          </div>

          {/* Vibe Tag Filter Pills */}
          <div className="wed-vibe-filter-row" aria-label="Filter performers by vibe">
            {VIBE_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`wed-vibe-chip ${selectedVibeTag === tag ? 'is-active' : ''}`}
                onClick={() => setSelectedVibeTag(tag)}
              >
                {tag}
              </button>
            ))}
            {rosterCityFilter !== 'All' && (
              <button
                type="button"
                className="wed-vibe-chip is-active"
                onClick={() => setRosterCityFilter('All')}
              >
                City: {rosterCityFilter} ✕
              </button>
            )}
          </div>

          {filteredArtists.length > 0 ? (
            <div className="wed-roster-grid">
              {filteredArtists.map((artist) => {
                const displayName = formatArtistDisplayName(artist.name, artist.stage_name || artist.alias);
                const imgSrc =
                  artist.img ||
                  artist.image_url ||
                  artist.cover_image_url ||
                  artist.artist_images?.[0]?.image_url ||
                  DEFAULT_POSTER;
                const ratingVal = Number(artist.rating || 4.9).toFixed(1);
                const weddingsCount = artist.successful_bookings || 42;
                const startFee = Number(artist.price_min || 35000);
                const bestFor = deriveBestForTags(artist);
                const isAdded = shortlistedArtists.includes(displayName);
                const slug = getCanonicalArtistSlug(artist);

                return (
                  <article key={artist.id || displayName} className="wed-shimmer-card wed-artist-card">
                    <div className="wed-jharokha-frame">
                      <Image
                        src={imgSrc}
                        alt={`${displayName} Indian wedding performer`}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="wed-jharokha-img"
                      />
                      <span className="wed-artist-verified-tag">
                        <Check size={11} aria-hidden="true" />
                        <span>Verified Wedding Artist</span>
                      </span>
                      <button
                        type="button"
                        className="wed-reel-chip-btn"
                        onClick={() =>
                          setActiveVideo({
                            title: `${displayName} — Live Wedding Stage Reel`,
                            url: stageReels[0]?.video_url || '/videos/terrace_sundowner_jam.mp4',
                            orientation: 'landscape',
                          })
                        }
                      >
                        <Play size={11} fill="currentColor" aria-hidden="true" />
                        <span>Watch Live Reel</span>
                      </button>
                    </div>

                    <div className="wed-artist-rating-row">
                      <span className="wed-rating-gold">
                        ★ {ratingVal} ({weddingsCount} Weddings)
                      </span>
                      <Link
                        href={`/artist/${slug}`}
                        prefetch={false}
                        style={{ color: 'var(--wed-rose-muted)', fontSize: 12, textDecoration: 'underline' }}
                      >
                        Full Profile
                      </Link>
                    </div>

                    <h3 className="wed-artist-name">{displayName}</h3>
                    <p className="wed-artist-sub">
                      {artist.category || 'Live Performer'} • {artist.city || 'Delhi-NCR'}
                    </p>

                    <div className="wed-best-for-row">
                      {bestFor.map((tag) => (
                        <span key={tag} className="wed-best-for-pill">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="wed-artist-fee-row">
                      <span style={{ fontSize: 12.5, color: 'var(--wed-rose-muted)' }}>Starting Fee</span>
                      <strong style={{ fontSize: 16, color: 'var(--wed-ivory)' }}>
                        Starts ₹{startFee.toLocaleString('en-IN')} / function
                      </strong>
                    </div>

                    <div className="wed-artist-cta-pair">
                      <button
                        type="button"
                        className="wed-coral-btn"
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
                        className={`wed-shortlist-btn ${isAdded ? 'is-added' : ''}`}
                        onClick={() => handleToggleShortlist(displayName)}
                      >
                        {isAdded ? '✓ Added' : '+ Shortlist'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="wed-ritual-preview-panel" style={{ gridTemplateColumns: '1fr', textAlign: 'center' }}>
              <div>
                <h3 className="wed-artist-name">Touring Performers Available Across India</h3>
                <p className="wed-sec-sub" style={{ margin: '8px auto 18px' }}>
                  No exact local filter match — reset filters to browse artists who travel seamlessly to {rosterCityFilter} weddings.
                </p>
                <button
                  type="button"
                  className="wed-coral-btn"
                  onClick={() => {
                    setActiveCeremonyTab('all');
                    setRosterCityFilter('All');
                    setSelectedVibeTag('All');
                  }}
                >
                  Reset Wedding Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 5: BUILD YOUR 2-DAY SHADI LINEUP (PACKAGE ESTIMATOR)
         ==================================================================== */}
      <section ref={estimatorRef} id="lineup-estimator" className="wed-section wed-section-espresso" aria-labelledby="estimator-heading">
        <div className="wed-container">
          <div className="wed-sec-head">
            <div>
              <span className="wed-sec-eyebrow">
                <Sliders size={12} aria-hidden="true" />
                Interactive Lineup Calculator
              </span>
              <h2 id="estimator-heading" className="wed-sec-title">
                Build Your <span className="wed-gold-text">2-Day Shadi Lineup</span>
              </h2>
              <p className="wed-sec-sub">
                Toggle the ceremonies you are hosting to calculate instant transparent direct fees plus 15% multi-function bundle savings.
              </p>
            </div>
          </div>

          <div className="wed-estimator-wrap">
            <div className="wed-estimator-list">
              {ESTIMATOR_CEREMONIES.map((item) => {
                const isSelected = selectedCeremonies.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="switch"
                    aria-checked={isSelected}
                    className={`wed-estimator-item ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleToggleCeremonyEstimate(item.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span className="wed-estimator-check" aria-hidden="true">
                        {isSelected && <Check size={15} strokeWidth={3} />}
                      </span>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--wed-ivory)', fontSize: 15.5 }}>
                          {item.label}
                        </strong>
                        <span style={{ fontSize: 12.5, color: 'var(--wed-rose-muted)' }}>
                          {item.sub}
                        </span>
                      </div>
                    </div>
                    <strong className="wed-gold-text" style={{ fontSize: 16 }}>
                      ₹{item.price.toLocaleString('en-IN')}
                    </strong>
                  </button>
                );
              })}
            </div>

            <div className="wed-estimator-summary">
              <div>
                {estimatorTotals.hasBundleDiscount && (
                  <span className="wed-savings-pill">
                    Multi-Function Bundle Applied (Save 15%)
                  </span>
                )}
                <span className="wed-ritual-detail-label">Estimated Total Budget</span>
                <div className="wed-total-price-big">
                  ₹{estimatorTotals.total.toLocaleString('en-IN')}
                </div>
                {estimatorTotals.hasBundleDiscount && (
                  <p style={{ fontSize: 13.5, color: 'var(--wed-mehendi)', marginTop: 8, fontWeight: 600 }}>
                    You save ₹{estimatorTotals.discount.toLocaleString('en-IN')} vs booking individually (Standard ₹{estimatorTotals.subtotal.toLocaleString('en-IN')})
                  </p>
                )}
              </div>

              <div style={{ marginTop: 24 }}>
                <button
                  type="button"
                  className="wed-coral-btn"
                  style={{ width: '100%' }}
                  onClick={() =>
                    openQuickModal({
                      ceremony:
                        estimatorTotals.items.map((x) => x.label).join(' + ') ||
                        'Full 2-Day Shadi Lineup',
                      budget: `₹${estimatorTotals.total.toLocaleString('en-IN')} (Est. Lineup)`,
                    })
                  }
                >
                  <Phone size={16} aria-hidden="true" />
                  <span>Get Custom Lineup Proposal on WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 6: MAGNEVENTS "ZERO-STRESS SHADI" TRUST & GUARANTEE STRIP
         ==================================================================== */}
      <section className="wed-section" aria-labelledby="trust-heading">
        <div className="wed-container">
          <div className="wed-sec-head is-centered">
            <span className="wed-sec-eyebrow">Zero-Stress Shadi Promise</span>
            <h2 id="trust-heading" className="wed-sec-title">
              Built for Indian Wedding <span className="wed-gold-text">Peace of Mind</span>
            </h2>
          </div>

          <div className="wed-trust-grid">
            <div className="wed-shimmer-card wed-trust-card">
              <div className="wed-trust-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 2L15 8H9L12 2Z" />
                  <circle cx="12" cy="14" r="6" />
                </svg>
              </div>
              <h3 className="wed-ritual-card-title" style={{ fontSize: 19, marginBottom: 8 }}>
                0% Middleman Markup
              </h3>
              <p className="wed-ritual-detail-text" style={{ color: 'var(--wed-rose-muted)' }}>
                Direct artist contracts with transparent ₹ pricing and zero broker commissions.
              </p>
            </div>

            <div className="wed-shimmer-card wed-trust-card">
              <div className="wed-trust-icon" aria-hidden="true">
                <ShieldCheck size={22} />
              </div>
              <h3 className="wed-ritual-card-title" style={{ fontSize: 19, marginBottom: 8 }}>
                Ironclad Backup Guarantee
              </h3>
              <p className="wed-ritual-detail-text" style={{ color: 'var(--wed-rose-muted)' }}>
                Instant A-list replacement standby coverage in case of travel or health emergencies.
              </p>
            </div>

            <div className="wed-shimmer-card wed-trust-card">
              <div className="wed-trust-icon" aria-hidden="true">
                <Music size={22} />
              </div>
              <h3 className="wed-ritual-card-title" style={{ fontSize: 19, marginBottom: 8 }}>
                Technical Rider &amp; Sound Managed
              </h3>
              <p className="wed-ritual-detail-text" style={{ color: 'var(--wed-rose-muted)' }}>
                We coordinate mixers, mics, and stage monitors directly with your venue &amp; decor team.
              </p>
            </div>

            <div className="wed-shimmer-card wed-trust-card">
              <div className="wed-trust-icon" aria-hidden="true">
                <MapPin size={22} />
              </div>
              <h3 className="wed-ritual-card-title" style={{ fontSize: 19, marginBottom: 8 }}>
                PAN-India &amp; Destination Ready
              </h3>
              <p className="wed-ritual-detail-text" style={{ color: 'var(--wed-rose-muted)' }}>
                Seamless artist logistics across metros, Tier-2 cities, and royal palace venues.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 7: REAL INDIAN WEDDINGS & FAMILY TESTIMONIALS
         ==================================================================== */}
      <section ref={storiesRef} id="real-weddings" className="wed-section wed-section-espresso" aria-labelledby="stories-heading">
        <div className="wed-container">
          <div className="wed-sec-head">
            <div>
              <span className="wed-sec-eyebrow">
                <Users size={12} aria-hidden="true" />
                Real Family Celebrations
              </span>
              <h2 id="stories-heading" className="wed-sec-title">
                Real Indian Weddings &amp; <span className="wed-gold-text">Host Stories</span>
              </h2>
            </div>
          </div>

          <div className="wed-stories-grid">
            {REAL_WEDDING_STORIES.map((story) => (
              <article key={story.title} className="wed-shimmer-card wed-story-card">
                <div style={{ display: 'flex', gap: 4, color: 'var(--wed-gold)', marginBottom: 12 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" aria-hidden="true" />
                  ))}
                </div>
                <h3 className="wed-ritual-card-title" style={{ fontSize: 21, marginBottom: 10 }}>
                  {story.title}
                </h3>
                <p className="wed-ritual-detail-text" style={{ color: 'var(--wed-rose-muted)' }}>
                  &ldquo;{story.quote}&rdquo;
                </p>
                <div className="wed-story-meta-bar">
                  <span>{story.artists}</span>
                  <span>•</span>
                  <span>{story.guests}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 8: FLOATING CURATOR + MOBILE BAR + 2-STEP BOOKING MODAL
         ==================================================================== */}
      <button
        type="button"
        className="wed-floating-curator"
        onClick={() => openQuickModal()}
      >
        <span className="wed-pulse-dot" aria-hidden="true" />
        <span>Need help choosing artists? Chat with our Wedding Curator</span>
      </button>

      <div className="wed-mobile-sticky-bar">
        <div>
          <strong style={{ display: 'block', fontSize: 13.5, color: 'var(--wed-ivory)' }}>
            Royal Shadi Lineup
          </strong>
          <span style={{ fontSize: 11.5, color: 'var(--wed-gold-light)' }}>
            0% Commission • Pan-India
          </span>
        </div>
        <button
          type="button"
          className="wed-coral-btn"
          onClick={() => openQuickModal()}
        >
          Check Wedding Dates
        </button>
      </div>

      {/* Dark-Gold 2-Step Quick Enquiry Modal */}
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
                <span className="wed-sec-eyebrow" style={{ marginBottom: 6 }}>
                  Magnevents Wedding Curator
                </span>
                <h2 id="wed-modal-title" className="wed-artist-name" style={{ marginBottom: 0 }}>
                  {modalArtist ? `Check Date for ${modalArtist}` : 'Check Wedding Artist Availability'}
                </h2>
              </div>
              <button
                type="button"
                className="wed-ghost-btn"
                style={{ padding: 9 }}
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
                    Step 2: WhatsApp Confirmation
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
                      className="wed-coral-btn"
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
                      <label htmlFor="m-fullname">Your Full Name *</label>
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
                        className="wed-ghost-btn"
                        onClick={() => setModalStep(1)}
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="wed-coral-btn"
                        style={{ flex: 1 }}
                      >
                        <span>
                          {submitting ? 'Confirming Request...' : 'Confirm & Send Quotes →'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '12px 0' }} role="status">
                <ShieldCheck size={42} color="#E8B954" style={{ margin: '0 auto 12px' }} />
                <h3 className="wed-artist-name">Wedding Enquiry Confirmed</h3>
                {submittedBooking.referenceCode && (
                  <p style={{ color: 'var(--wed-gold-light)', fontWeight: 800, margin: '8px 0' }}>
                    REF ID: {submittedBooking.referenceCode}
                  </p>
                )}
                <p className="wed-artist-sub">
                  Our Wedding Curator will WhatsApp verified artist videos &amp; direct availability for <strong>{modalCity}</strong> to +91 {phone} within 10 minutes.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 18 }}>
                  {submittedBooking.waUrl && (
                    <a
                      href={submittedBooking.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wed-coral-btn"
                    >
                      <Phone size={15} aria-hidden="true" />
                      <span>Open WhatsApp Chat</span>
                    </a>
                  )}
                  <button
                    type="button"
                    className="wed-ghost-btn"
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

      {/* Video Reel Modal */}
      <VideoModal
        isOpen={Boolean(activeVideo)}
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
