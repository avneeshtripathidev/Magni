"use client";

import React from 'react';
import Link from 'next/link';
import { MapPin, Calendar, Sparkles, Music, Shield, Volume2, ArrowRight } from 'lucide-react';
import { MASTER_OCCASIONS } from '@/app/constants/masterOccasionTaxonomy';
import { INDIAN_CITIES_1063 } from '@/app/constants/indianCities1063';
import { NEARBY_CITY_CLUSTERS, getNearbyCities } from '@/app/utils/cityProximity';
import '@/app/styles/components/CrawlerDiscoveryHubs.css';

export default function CrawlerDiscoveryHubs({
  currentCity = 'Delhi',
  currentCategory = 'Singer',
  currentOccasion = null,
  startingPrice = '₹5,999'
}) {
  const normCity = (currentCity || 'Delhi').toLowerCase().trim();
  const citySlug = normCity.replace(/[\s_]+/g, '-');
  const catSlug = (currentCategory || 'Singer').toLowerCase().replace(/[\s_]+/g, '-');

  // Find city info in master 1063 list
  const cityInfo = INDIAN_CITIES_1063.find(c => c.slug === citySlug || c.name.toLowerCase() === normCity);
  const stateName = cityInfo ? cityInfo.state : 'India';

  // 1. Compute 8 Nearby Cities / Regional Hubs
  let nearbyCityNames = getNearbyCities(currentCity);
  if (!nearbyCityNames || nearbyCityNames.length < 4) {
    // Find sister cities from same state
    const sameStateCities = INDIAN_CITIES_1063
      .filter(c => c.state === stateName && c.slug !== citySlug)
      .map(c => c.name);
    nearbyCityNames = Array.from(new Set([...(nearbyCityNames || []), ...sameStateCities]));
  }
  // Ensure we have 8 distinct cities
  if (nearbyCityNames.length < 8) {
    const popularHubs = ['Delhi', 'Mumbai', 'Bengaluru', 'Jaipur', 'Lucknow', 'Chandigarh', 'Pune', 'Goa', 'Indore'];
    nearbyCityNames = Array.from(new Set([...nearbyCityNames, ...popularHubs]));
  }
  const top8Nearby = nearbyCityNames
    .filter(c => c.toLowerCase() !== normCity)
    .slice(0, 8)
    .map(name => {
      const slug = name.toLowerCase().replace(/[\s_]+/g, '-');
      return {
        name: name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        slug,
        url: `/${catSlug}-in-${slug}`
      };
    });

  // 2. Compute 8 Related Occasion Links in the Same City
  const top8Occasions = MASTER_OCCASIONS
    .slice(0, 8)
    .map(occ => ({
      name: occ.name,
      shortName: occ.shortName,
      slug: occ.slug,
      url: `/${occ.slug}-entertainment-in-${citySlug}`,
      startingPrice: occ.pricing.startingPriceLabel
    }));

  // 3. Cross-Category Performance Links in the Same City
  const crossCategories = [
    { label: `Wedding Singer in ${currentCity}`, url: `/wedding-singer-in-${citySlug}` },
    { label: `Live Band in ${currentCity}`, url: `/live-band-in-${citySlug}` },
    { label: `Party DJ in ${currentCity}`, url: `/dj-in-${citySlug}` },
    { label: `Wedding DJ in ${currentCity}`, url: `/wedding-dj-in-${citySlug}` },
    { label: `Sufi Singer in ${currentCity}`, url: `/sufi-singer-in-${citySlug}` },
    { label: `Bollywood Singer in ${currentCity}`, url: `/bollywood-singer-in-${citySlug}` },
    { label: `House Party Singer in ${currentCity}`, url: `/house-party-singer-in-${citySlug}` },
    { label: `Sangeet Singer in ${currentCity}`, url: `/sangeet-singer-in-${citySlug}` },
  ];

  return (
    <section className="crawler-discovery-mesh" aria-label="Explore Entertainment & Related Cities">
      <div className="mesh-container">
        
        {/* Curfew & Localized Booking Guarantee Banner */}
        <div className="mesh-compliance-card">
          <div className="mesh-compliance-icon">
            <Volume2 size={24} className="compliance-svg" />
          </div>
          <div className="mesh-compliance-body">
            <div className="mesh-compliance-title">
              Local Sound Norms &amp; Curfew Advisory for {currentCity}
            </div>
            <p className="mesh-compliance-desc">
              Outdoor banquet and lawn music across {currentCity} ({stateName}) strictly adheres to the 10:00 PM Indian Supreme Court sound curfew. Indoor soundproofed ballrooms allow high-energy DJ sets past midnight. Acoustic &amp; living-room performances remain compliant in residential societies.
            </p>
          </div>
          <div className="mesh-compliance-badge">
            <Shield size={16} />
            <span>100% Artist Arrival Guarantee</span>
          </div>
        </div>

        {/* Grid of Link Equity Hubs */}
        <div className="mesh-grid">
          
          {/* Column 1: 8 Nearby Cities / Regional Hubs */}
          <div className="mesh-card">
            <div className="mesh-card-header">
              <MapPin size={20} className="mesh-icon" />
              <h3 className="mesh-card-title">Nearby Cities &amp; Travel Hubs</h3>
            </div>
            <p className="mesh-card-subtitle">
              Verified {currentCategory}s available within travel radius of {currentCity}:
            </p>
            <ul className="mesh-link-list">
              {top8Nearby.map((city, idx) => (
                <li key={idx} className="mesh-link-item">
                  <Link href={city.url} className="mesh-anchor">
                    <span>{currentCategory} in {city.name}</span>
                    <ArrowRight size={14} className="mesh-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: 8 High-Intent Occasions in this City */}
          <div className="mesh-card">
            <div className="mesh-card-header">
              <Calendar size={20} className="mesh-icon" />
              <h3 className="mesh-card-title">Event &amp; Wedding Occasions in {currentCity}</h3>
            </div>
            <p className="mesh-card-subtitle">
              Specialized artist lineups curated for {currentCity} celebrations:
            </p>
            <ul className="mesh-link-list">
              {top8Occasions.map((occ, idx) => (
                <li key={idx} className="mesh-link-item">
                  <Link href={occ.url} className="mesh-anchor">
                    <span>{occ.name}</span>
                    <span className="mesh-price-tag">{occ.startingPrice}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Cross-Category Performer Discovery */}
          <div className="mesh-card">
            <div className="mesh-card-header">
              <Music size={20} className="mesh-icon" />
              <h3 className="mesh-card-title">Other Live Performers in {currentCity}</h3>
            </div>
            <p className="mesh-card-subtitle">
              Explore diverse live entertainment formats for your {currentCity} event:
            </p>
            <ul className="mesh-link-list">
              {crossCategories.map((cat, idx) => (
                <li key={idx} className="mesh-link-item">
                  <Link href={cat.url} className="mesh-anchor">
                    <span>{cat.label}</span>
                    <ArrowRight size={14} className="mesh-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Master City Hub Navigation Bar */}
        <div className="mesh-footer-hub">
          <div className="mesh-footer-left">
            <Sparkles size={16} className="text-amber-400" />
            <span>Looking for full city coverage?</span>
          </div>
          <Link href={`/city/${citySlug}`} className="mesh-city-hub-btn">
            View All Live Entertainment in {currentCity} &rarr;
          </Link>
        </div>

      </div>
    </section>
  );
}
