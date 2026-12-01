"use client"

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter, usePathname } from 'next/navigation'
import { bookingService } from '@/app/services/bookingService'
import { validateName, validateEmail, validatePhone } from '@helpers/validation';
import { getUserGeolocation, getCachedGeolocation, getSilentLocationIfGranted } from '@/app/utils/geolocation'
import { isGoogleAdsOfferEligible } from '@/app/utils/googleAdsAttribution'
import { getTopAdSettings } from '@/app/services/settingsClientCache'
import '@/app/styles/components/ContactModal.css'

export default function ContactModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [formType, setFormType] = useState('booking')
  const [initialArtist, setInitialArtist] = useState(null)
  const [initialPlan, setInitialPlan] = useState(null)
  const [initialService, setInitialService] = useState(null)
  const [initialDate, setInitialDate] = useState(null)
  const [discountValue, setDiscountValue] = useState(null)
  const pathname = usePathname();

  useEffect(() => {
    if (!isOpen || discountValue !== null) return;
    getTopAdSettings()
      .then(data => {
        if (data && data.textDesktop) {
          const match = data.textDesktop.match(/(\d+)%/);
          if (match) setDiscountValue(match[1]);
        }
      })
      .catch(err => console.error('Failed to fetch discount', err));
  }, [isOpen, discountValue]);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);


  useEffect(() => {
    const handleOpenModal = (e) => {
      const type = e.detail?.type || 'booking';
      const artist = e.detail?.artist || null;
      const plan = e.detail?.pricingPlan || null;
      const service = e.detail?.service || null;
      const date = e.detail?.preferredDate || e.detail?.date || null;

      setFormType(type);
      setInitialArtist(artist);
      setInitialPlan(plan);
      setInitialService(service);
      setInitialDate(date);
      setIsOpen(true);
    };

    window.addEventListener('open-contact-modal', handleOpenModal);
    return () => window.removeEventListener('open-contact-modal', handleOpenModal);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.documentElement.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
      document.documentElement.classList.add('modal-open')
      document.body.classList.add('modal-open')
    } else {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
      document.documentElement.classList.remove('modal-open')
      document.body.classList.remove('modal-open')
    }
    return () => {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
      document.documentElement.classList.remove('modal-open')
      document.body.classList.remove('modal-open')
    }
  }, [isOpen])

  const onClose = () => setIsOpen(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          key="contact-modal" 
          className="lux-modal-root"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            className="lux-modal-backdrop"
            initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        <motion.div
          className={`lux-modal-content ${formType}`}
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 30 }}
          transition={{ type: "spring", damping: 30, stiffness: 400 }}
        >
          <div className="modal-glow-bg" />

          <button className="lux-modal-close" onClick={onClose} aria-label="Close modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>

          <div className="lux-modal-header" style={{ position: 'relative', paddingTop: '4px', paddingRight: '44px', marginBottom: '18px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', color: '#fff', fontSize: '30px', margin: '0 0 8px 0', lineHeight: 1.25 }}>
              {formType === 'register' ? 'Artist Registration' : formType === 'offer' ? (discountValue ? `Claim Upto ${discountValue}% OFF!` : 'Claim Special Offer!') : 'Book an Artist'}
            </h3>
            {initialArtist ? (
              <div style={{ marginTop: '12px', padding: '10px 16px', background: 'rgba(232, 185, 67, 0.1)', border: '1px solid rgba(232, 185, 67, 0.2)', borderRadius: '8px', display: 'inline-block' }}>
                <span style={{ color: '#E8B943', fontSize: '14px', fontWeight: '500' }}>
                  Booking Inquiry for: {typeof initialArtist === 'string' ? initialArtist : initialArtist?.name || 'Artist'}
                </span>
              </div>
            ) : initialPlan ? (
              <div style={{ marginTop: '12px', padding: '10px 16px', background: 'rgba(232, 185, 67, 0.1)', border: '1px solid rgba(232, 185, 67, 0.2)', borderRadius: '8px', display: 'inline-block', width: '100%', textAlign: 'left' }}>
                <span style={{ color: '#E8B943', fontSize: '15px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
                  Selected Package: {initialPlan.name} ({initialPlan.price})
                </span>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', display: 'block' }}>
                  Tagline: {initialPlan.tagline}
                </span>
              </div>
            ) : initialService ? (
              <div style={{ marginTop: '12px', padding: '10px 16px', background: 'rgba(232, 185, 67, 0.1)', border: '1px solid rgba(232, 185, 67, 0.2)', borderRadius: '8px', display: 'inline-block', width: '100%', textAlign: 'left' }}>
                <span style={{ color: '#E8B943', fontSize: '15px', fontWeight: '700', display: 'block' }}>
                  Selected Service: {typeof initialService === 'string' ? initialService : initialService?.title || 'Event Service'}
                </span>
                {typeof initialService === 'object' && initialService?.desc && (
                  <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                    {initialService.desc}
                  </span>
                )}
              </div>
            ) : (
              <p>
                {formType === 'register' ? 'Showcase your talent to the world. Join Magnevents and perform at premium venues.' :
                 formType === 'offer' ? `Fill out the form below to claim your exclusive ${discountValue ? 'upto ' + discountValue + '% ' : '60% '}discount on your first booking with Magnevents!` :
                 'Tell us your event details and get verified artist availability and instant quotes with zero markup.'}
              </p>
            )}
          </div>

          <InnerContactForm 
            formType={formType}
            initialArtist={initialArtist}
            initialPlan={initialPlan}
            initialService={initialService}
            initialDate={initialDate}
            discountValue={discountValue}
            onClose={onClose}
          />
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  )
}

function InnerContactForm({ formType, initialArtist, initialPlan, initialService, initialDate, discountValue, onClose }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const [selectedArtistTypes, setSelectedArtistTypes] = useState([])
  const [selectedBudget, setSelectedBudget] = useState('')
  const [selectedEventType, setSelectedEventType] = useState('')
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', date: '', location: ''
  });

  const [geoData, setGeoData] = useState({ latitude: null, longitude: null, detectedLocation: '' });
  const [isDetectingLoc, setIsDetectingLoc] = useState(false);

  const handleDetectLocation = async () => {
    setIsDetectingLoc(true);
    const geo = await getUserGeolocation();
    setIsDetectingLoc(false);
    if (geo.success) {
      setGeoData({ latitude: geo.latitude, longitude: geo.longitude, detectedLocation: geo.detectedLocation });
      if (geo.city || geo.detectedLocation) {
        setFormData(prev => ({ ...prev, location: prev.location || geo.city || geo.detectedLocation }));
      }
    }
  };

  useEffect(() => {
    getSilentLocationIfGranted().then(geo => {
      if (geo && geo.success) {
        setGeoData({ latitude: geo.latitude, longitude: geo.longitude, detectedLocation: geo.detectedLocation });
        if (geo.city || geo.detectedLocation) {
          setFormData(prev => ({ ...prev, location: prev.location || geo.city || geo.detectedLocation }));
        }
      }
    });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const sanitizedValue = value.replace(/[^\d+]/g, '');
      setFormData(prev => ({ ...prev, [name]: sanitizedValue }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  useEffect(() => {
    if (initialDate) {
      setFormData(prev => ({ ...prev, date: initialDate }));
    }
  }, [initialDate]);

  useEffect(() => {
    if (initialPlan) {
      const planName = initialPlan.name.toLowerCase();
      if (planName.includes('singer')) {
        setSelectedArtistTypes(['Singer']); setSelectedBudget('5k_10k');
      } else if (planName.includes('duo')) {
        setSelectedArtistTypes(['Singer', 'Musician']); setSelectedBudget('10k_20k');
      } else if (planName.includes('band')) {
        setSelectedArtistTypes(['Music Band']); setSelectedBudget('20k_35k');
      }
      setSelectedEventType('');
    } else if (initialService) {
      setSelectedArtistTypes([]); setSelectedBudget(''); setSelectedEventType('');
    } else if (initialArtist) {
      const tag = typeof initialArtist === 'object' ? (initialArtist.category || '') : '';
      const artistCity = typeof initialArtist === 'object' ? (initialArtist.city || '') : '';
      if (artistCity) {
        setFormData(prev => ({ ...prev, location: prev.location || artistCity }));
      }
      
      const rawCat = tag.toLowerCase();
      let matchedChip = null;
      if (rawCat.includes('sing') || rawCat.includes('vocal')) matchedChip = 'Singer';
      else if (rawCat.includes('band') || rawCat.includes('group')) matchedChip = 'Music Band';
      else if (rawCat.includes('dj')) matchedChip = 'DJ';
      else if (rawCat.includes('rap') || rawCat.includes('hip')) matchedChip = 'Rapper / Hip-Hop';
      else if (rawCat.includes('music') || rawCat.includes('guitar') || rawCat.includes('instrument')) matchedChip = 'Musician';
      else if (rawCat.includes('comed')) matchedChip = 'Comedian';
      else if (rawCat.includes('anchor') || rawCat.includes('emcee') || rawCat.includes('mc')) matchedChip = 'Anchor';
      else if (rawCat.includes('danc')) matchedChip = 'Dancer';
      else if (rawCat.includes('magic')) matchedChip = 'Magician';

      if (matchedChip) {
        setSelectedArtistTypes([matchedChip]);
      } else if (tag) {
        setSelectedArtistTypes([tag]);
      }
      setSelectedBudget(''); setSelectedEventType('');
    } else {
      setSelectedArtistTypes([]); setSelectedBudget(''); setSelectedEventType('');
    }
  }, [initialPlan, initialService, initialArtist]);

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')
    const nameVal = formData.name || ''; const phoneVal = formData.phone || ''; const emailVal = formData.email || '';
    if (!phoneVal && !emailVal) return setFormError('Please provide either a Phone number or an Email ID.');
    if (nameVal) { const nameErr = validateName(nameVal); if (nameErr) return setFormError(nameErr); }
    if (phoneVal) { const phoneErr = validatePhone(phoneVal); if (phoneErr) return setFormError(phoneErr); }
    if (emailVal) { const emailErr = validateEmail(emailVal); if (emailErr) return setFormError(emailErr); }

    let deviceType = 'D';
    if (typeof window !== 'undefined') {
      if (window.innerWidth <= 768) deviceType = 'M';
      else if (window.innerWidth <= 1024) deviceType = 'T';
    }

    const submissionData = { 
      ...formData, 
      name: formData.name, 
      eventType: selectedEventType, 
      artistType: selectedArtistTypes, 
      budget: selectedBudget, 
      selectedArtist: initialArtist, 
      selectedPlan: initialPlan, 
      selectedService: initialService, 
      deviceType,
      latitude: geoData.latitude,
      longitude: geoData.longitude,
      detectedLocation: geoData.detectedLocation
    }
    const res = bookingService.submitInstantRequest({ 
      ...submissionData, 
      formType, 
      formName: 'Artist Booking Modal' 
    });

    setSubmitted(true);
    setIsSubmitting(false);
    const refParam = res?.referenceCode ? `?ref=${encodeURIComponent(res.referenceCode)}` : '';
    setTimeout(() => {
      router.push(`/thank-you${refParam}`);
    }, 400);
  }

  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="lux-modal-success">
        <div className="lux-success-ring"><div className="lux-success-check">✓</div></div>
        <h4>Submission Received!</h4>
        <p>Your details have been securely sent. A booking concierge will reach out to you within 24 hours.</p>
      </motion.div>
    )
  }

  return (
    <form className="lux-modal-form" onSubmit={handleSubmit}>

      <div className="lux-form-row">
        <div className="lux-form-group">
          <label htmlFor="modal-name">Name</label>
          <input id="modal-name" name="name" type="text" required placeholder="e.g. Avneesh Tripathi" value={formData.name} onChange={handleChange} autoComplete="name" />
        </div>
        <div className="lux-form-group">
          <label htmlFor="modal-phone">Phone no.</label>
          <input id="modal-phone" name="phone" type="tel" required={formType === 'offer'} placeholder="+91 9XXX-XXXXXX" value={formData.phone} onChange={handleChange} autoComplete="tel" />
        </div>
      </div>
      {formType !== 'offer' && (
        <>
          <div className="lux-form-row">
            <div className="lux-form-group">
              <label htmlFor="modal-email">Email ID</label>
              <input id="modal-email" name="email" type="email" placeholder="name@email.com" value={formData.email} onChange={handleChange} autoComplete="email" />
            </div>
            <div className="lux-form-group">
              <label htmlFor="modal-date">Event Date</label>
              <input id="modal-date" name="date" type="date" required value={formData.date} min={new Date().toISOString().split('T')[0]} max="2030-12-31" onChange={handleChange} onClick={(e) => e.target.showPicker && e.target.showPicker()} />
            </div>
          </div>
          <div className="lux-form-row">
            <div className="lux-form-group">
              <label htmlFor="modal-event-type">Event Type</label>
              <select id="modal-event-type" required value={selectedEventType} onChange={(e) => setSelectedEventType(e.target.value)}>
                <option value="" disabled>Select event type...</option>
                <option value="Wedding">Wedding</option>
                <option value="Sangeet">Sangeet</option>
                <option value="Corporate">Corporate Event</option>
                <option value="College">College Fest</option>
                <option value="Private">Private Party</option>
                <option value="Concert">Concert / Festival</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="lux-form-group">
              <label htmlFor="modal-location">Location</label>
              <input id="modal-location" name="location" type="text" required placeholder="Delhi, Mumbai, Lucknow..." value={formData.location} onChange={handleChange} />
            </div>
          </div>
          <div className="lux-form-row">
            <div className="lux-form-group full-width">
              <label>Artist Type (Multiple allowed)</label>
              <div className="artist-type-grid">
                {['Singer', 'Music Band', 'DJ', 'Rapper / Hip-Hop', 'Musician', 'Comedian', 'Anchor', 'Dancer', 'Magician'].map(type => (
                  <button key={type} type="button" className={`artist-chip ${selectedArtistTypes.includes(type) ? 'active' : ''}`} onClick={() => { setSelectedArtistTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]) }}>{type}</button>
                ))}
              </div>
            </div>
            <div className="lux-form-group">
              <label htmlFor="modal-budget">Budget range</label>
              <select id="modal-budget" required value={selectedBudget} onChange={(e) => setSelectedBudget(e.target.value)}>
                <option value="" disabled>Select Budget</option>
                <option value="5k_10k">5000-10000</option>
                <option value="10k_20k">10000-20000</option>
                <option value="20k_35k">20000-35000</option>
                <option value="35k_50k">35000-50000</option>
                <option value="50k_80k">50000-80000</option>
                <option value="80k_1.2L">80000-1.2L</option>
                <option value="1.2L_1.5L">1.2L-1.5L</option>
                <option value="1.5L_2L">1.5L-2L</option>
                <option value="2L_3L">2L-3L</option>
                <option value="3L_5L">3L-5L</option>
                <option value="5L_plus">5L+</option>
              </select>
            </div>
          </div>
        </>
      )}
      {formError && (
        <div style={{ color: '#D65050', fontSize: '13px', marginTop: '5px', marginBottom: '15px', padding: '10px 14px', background: 'rgba(214, 80, 80, 0.1)', borderRadius: '8px', border: '1px solid rgba(214, 80, 80, 0.2)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          {formError}
        </div>
      )}
      <div className="lux-modal-footer" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
        <button type="submit" className="btn-submit-premium" disabled={isSubmitting}>
          <span className="btn-text">{isSubmitting ? 'Processing...' : (formType === 'register' ? 'Register as Artist' : formType === 'offer' ? (discountValue ? `Claim Upto ${discountValue}% Off & Request Booking` : 'Claim Offer & Request Booking') : 'Submit Booking Request')}</span>
          <div className="btn-glow" />
        </button>
        {formType !== 'offer' && (
          <a href={`https://wa.me/918076515257?text=Hi%20Magnevents,%20I'm%20interested%20in%20booking%20an%20artist!`} target="_blank" rel="noopener noreferrer" className="btn-whatsapp-premium">
            <span className="whatsapp-icon">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.458L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.725 1.451 5.437 0 9.857-4.403 9.86-9.809.001-2.618-1.01-5.08-2.858-6.93C16.528 2.015 14.07 1.006 11.453 1.006c-5.434 0-9.852 4.403-9.855 9.81-.001 2.062.54 4.079 1.566 5.86l-.99 3.613 3.712-.977zm11.304-6.816c-.302-.15-1.788-.882-2.066-.983-.277-.101-.478-.15-.678.15-.2.3-.775.983-.95 1.185-.175.201-.35.227-.652.076-.302-.15-1.274-.469-2.427-1.498-.897-.8-1.502-1.788-1.678-2.09-.175-.302-.019-.465.132-.615.136-.135.302-.35.454-.526.15-.176.2-.302.302-.503.101-.2.05-.376-.026-.526-.075-.15-.678-1.636-.93-2.243-.244-.59-.493-.51-.678-.518-.176-.008-.377-.01-.578-.01-.2 0-.527.075-.803.376-.277.301-1.055 1.031-1.055 2.516 0 1.485 1.079 2.921 1.229 3.122.15.2 2.125 3.245 5.148 4.549.719.311 1.28.497 1.717.637.722.23 1.38.197 1.901.12.58-.087 1.788-.73 2.04-1.435.252-.703.252-1.306.176-1.435-.076-.13-.277-.201-.578-.352z"/>
              </svg>
            </span>
            <span className="btn-text">OR CHAT ON WHATSAPP</span>
          </a>
        )}
        <div style={{ letterSpacing: '0.06em', fontSize: '10.5px', color: 'rgba(255,255,255,0.45)', textAlign: 'center', marginTop: '2px', fontWeight: '600' }}>
          🔒 256-BIT ENCRYPTED • INSTANT ARTIST AVAILABILITY
        </div>
      </div>
    </form>
  )
}
