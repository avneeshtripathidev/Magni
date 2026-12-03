/**
 * Magnevents Programmatic SEO & GEO Content & FAQ Generator
 * Generates authoritative, citation-grade, entity-rich localized content blocks
 * for live entertainment, singers, bands, DJs, and emcees across India.
 * 
 * Dynamically adapts to any Indian Metro, Tier-2, or Tier-3 town using real State
 * and Regional Hub logistics, eliminating templated thin content and soft 404s.
 */

import { INDIAN_CITIES_1063, getCityBySlug } from '../constants/indianCities1063.js';
import { getNearbyCities } from './cityProximity.js';

// Comprehensive Regional Hub & Logistics Map for all Indian States & Territories
export const STATE_REGIONAL_CONTEXT = {
  'Maharashtra': {
    hubs: ['Mumbai', 'Pune', 'Kolhapur', 'Nagpur', 'Nashik'],
    primaryHub: 'Pune / Mumbai',
    travelTransit: 'Artists and dedicated sound rider transport vans travel directly via express road and rail routes from nearby hubs.',
    curfew: 'Standard 10:00 PM outdoor sound curfew enforced across Maharashtra. Indoor banquet halls and acoustic private villa setups perform until late.',
    venues: 'Popular for destination wedding lawns, private hill farmhouses, luxury banquet halls, and club lounges.'
  },
  'Delhi (NCT)': {
    hubs: ['New Delhi', 'South Delhi', 'Noida', 'Gurugram', 'Aerocity'],
    primaryHub: 'Delhi NCR',
    travelTransit: 'Local artists and equipment crews arrive within 45–90 minutes with zero outstation travel logistics.',
    curfew: '10:00 PM outdoor sound curfew strictly regulated. Farmhouses in Chattarpur, Aerocity hotel ballrooms, and soundproof indoor venues support extended performances.',
    venues: 'Renowned for Chattarpur and Kapashera farmhouses, 5-star hotel ballrooms, and rooftop private lounges.'
  },
  'Haryana': {
    hubs: ['Gurugram', 'Faridabad', 'Chandigarh', 'Hisar', 'Panipat'],
    primaryHub: 'Delhi NCR / Chandigarh',
    travelTransit: 'Artists coordinate direct transit via NH-44 / KMP Expressway with complete sound gear transport support.',
    curfew: '10:00 PM outdoor curfew; indoor resort ballrooms and marriage palaces accommodate extended celebration sets.',
    venues: 'Grand marriage palaces, luxury golf resorts in Gurugram, and private farmhouse celebrations.'
  },
  'Uttar Pradesh': {
    hubs: ['Lucknow', 'Noida', 'Varanasi', 'Agra', 'Kanpur', 'Prayagraj'],
    primaryHub: 'Lucknow / Delhi NCR',
    travelTransit: 'Performers and sound engineers travel via regional expressway corridors with scheduled arrival 90 minutes prior to event soundchecks.',
    curfew: 'Standard 10:00 PM outdoor sound guideline. Indoor hotel ballrooms and convention lawns operate with required acoustic limits.',
    venues: 'Heritage wedding lawns, luxury hotel ballrooms, and private celebration venues.'
  },
  'Karnataka': {
    hubs: ['Bengaluru', 'Mysuru', 'Hubli-Dharwad', 'Mangaluru', 'Belagavi'],
    primaryHub: 'Bengaluru',
    travelTransit: 'Artists travel from Bengaluru and regional hubs with complete stage rider gear and wireless microphone equipment.',
    curfew: '10:00 PM sound restrictions for outdoor lawns. Soundproof indoor venues and resort ballrooms support late-night parties.',
    venues: 'Tech park event arenas, luxury resort lawns in Coorg/Chikmagalur, and Bengaluru palace grounds.'
  },
  'Telangana': {
    hubs: ['Hyderabad', 'Secunderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
    primaryHub: 'Hyderabad',
    travelTransit: 'Performers arrive smoothly with local sound technicians coordinating JBL/RCF sound and Pioneer DJ consoles.',
    curfew: '10:00 PM outdoor noise guidelines. Luxury convention centers and hotel ballrooms provide soundproof celebration facilities.',
    venues: 'Mega convention centers in Gachibowli/Madhapur, palace hotels, and private farmhouse lawns.'
  },
  'Gujarat': {
    hubs: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'],
    primaryHub: 'Ahmedabad / Surat',
    travelTransit: 'Direct road and train connectivity allows live vocalists, Garba/Bollywood bands, and DJs to arrive with stage setups.',
    curfew: '10:00 PM outdoor curfew; indoor party plots, club ballrooms, and resort properties accommodate extended wedding Sangeet programs.',
    venues: 'Grand party plots on SG Highway, heritage club lawns, and destination resort ballrooms.'
  },
  'Rajasthan': {
    hubs: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Bikaner'],
    primaryHub: 'Jaipur / Udaipur',
    travelTransit: 'Live performers and traditional fusion artists travel seamlessly across royal heritage wedding corridors.',
    curfew: '10:00 PM outdoor music rules. Palace courtyards and heritage havelis manage sound in full compliance with local tourism policies.',
    venues: 'World-famous royal palaces, heritage havelis, luxury destination resort lawns, and desert luxury camps.'
  },
  'West Bengal': {
    hubs: ['Kolkata', 'Siliguri', 'Durgapur', 'Asansol', 'Howrah'],
    primaryHub: 'Kolkata / North Bengal',
    travelTransit: 'Artists travel across regional transport hubs with full sound gear and acoustic sound monitors.',
    curfew: '10:00 PM outdoor sound regulation. Heritage clubs, banquet ballrooms, and riverside resort lawns accommodate musical evenings.',
    venues: 'Colonial heritage clubs, luxury hotel ballrooms in New Town/Rajarhat, and destination banquet lawns.'
  },
  'Punjab': {
    hubs: ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'],
    primaryHub: 'Chandigarh / Ludhiana',
    travelTransit: 'High-energy live Punjabi vocalists, Dhol masters, and DJ crews transit easily across the GT Road belt.',
    curfew: '10:00 PM outdoor curfew. Grand resort banquet palaces provide indoor soundproof facilities for late-night Baraat & Sangeet celebrations.',
    venues: 'Sprawling marriage palaces, resort lawns, and luxury club venues.'
  },
  'Tamil Nadu': {
    hubs: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
    primaryHub: 'Chennai / Coimbatore',
    travelTransit: 'Live vocalists, acoustic bands, and instrumentalists arrive with professional stage microphones and monitoring units.',
    curfew: 'Standard 10:00 PM outdoor curfew. Air-conditioned wedding halls (Mandapams) and hotel ballrooms host full live sound sets.',
    venues: 'Grand marriage mandapams, luxury beach resorts on ECR, and star hotel ballrooms.'
  },
  'Kerala': {
    hubs: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam'],
    primaryHub: 'Kochi',
    travelTransit: 'Performers and live acoustic duos arrive directly across coastal and highway corridors with portable sound towers.',
    curfew: '10:00 PM outdoor sound limits. Backwater luxury resorts and beach properties accommodate evening unplugged acoustic sessions.',
    venues: 'Backwater resorts in Kumarakom/Alleppey, heritage beach lawns in Kovalam/Varkala, and star hotel convention centers.'
  },
  'Odisha': {
    hubs: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Puri'],
    primaryHub: 'Bhubaneswar / Sambalpur',
    travelTransit: 'Live singers, regional Sufi artists, and wedding DJs travel directly from Bhubaneswar, Sambalpur, or Rourkela with sound transit support.',
    curfew: '10:00 PM outdoor sound regulation. Hotel banquet halls and resort mandaps host musical programs within local guidelines.',
    venues: 'Coastal destination wedding resorts in Puri, hotel ballrooms in Bhubaneswar, and convention lawns.'
  },
  'Madhya Pradesh': {
    hubs: ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur', 'Ujjain'],
    primaryHub: 'Indore / Bhopal',
    travelTransit: 'Performers travel via central rail and road corridors with stage sound gear arriving 90 minutes before showtime.',
    curfew: '10:00 PM outdoor curfew; indoor banquet halls and marriage garden lawns host wedding celebrations.',
    venues: 'Heritage hotel ballrooms, expansive marriage gardens, and luxury private farmhouses.'
  },
  'Goa': {
    hubs: ['North Goa', 'South Goa', 'Panaji', 'Margao', 'Candolim'],
    primaryHub: 'Panaji / Candolim',
    travelTransit: 'Local and visiting headline DJs, acoustic singers, and live bands operate across beach and inland resort properties.',
    curfew: '10:00 PM outdoor music policy strictly enforced across Goa beaches. Soundproof indoor ballrooms and approved event venues operate late.',
    venues: 'Beachfront wedding lawns, heritage Portuguese villas, luxury resort ballrooms, and sunset cruise decks.'
  },
  'Uttarakhand': {
    hubs: ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Roorkee'],
    primaryHub: 'Dehradun / Rishikesh',
    travelTransit: 'Acoustic singers, Sufi vocalists, and live duos transit across foothill resort belts with compact high-fidelity sound gear.',
    curfew: '10:00 PM outdoor silence zone rules in eco-sensitive foothill areas. Indoor resort banquet halls provide uninterrupted entertainment.',
    venues: 'Riverside luxury resorts in Rishikesh, mountain view lawns in Mussoorie/Nainital, and hotel ballrooms.'
  },
  'Bihar': {
    hubs: ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga'],
    primaryHub: 'Patna',
    travelTransit: 'Artists arrive via express highway and railway routes with dedicated sound engineer and equipment transport.',
    curfew: '10:00 PM outdoor sound policy. Indoor marriage banquet halls support extended family wedding celebrations.',
    venues: 'City hotel ballrooms, marriage lawns, and private celebration arenas.'
  },
  'Jharkhand': {
    hubs: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar'],
    primaryHub: 'Ranchi / Jamshedpur',
    travelTransit: 'Performers coordinate direct road and train travel with scheduled arrival for thorough technical soundchecks.',
    curfew: '10:00 PM outdoor sound regulations apply across municipal zones.',
    venues: 'Hotel ballrooms, club lawns, and private event banquet halls.'
  },
  'Assam': {
    hubs: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tezpur'],
    primaryHub: 'Guwahati',
    travelTransit: 'Performers travel across Northeast highway routes with professional sound systems and instrument setups.',
    curfew: '10:00 PM outdoor sound curfew enforced; indoor banquet centers facilitate late celebrations.',
    venues: 'Brahmaputra riverside resorts, hotel ballrooms in Guwahati, and tea garden heritage bungalows.'
  },
  'Himachal Pradesh': {
    hubs: ['Shimla', 'Manali', 'Dharamshala', 'Solan', 'Mandi'],
    primaryHub: 'Shimla / Chandigarh',
    travelTransit: 'Acoustic vocalists and duo performers arrive with specialized compact portable sound towers designed for hillside venues.',
    curfew: '10:00 PM outdoor tranquility norms strictly maintained across hill stations.',
    venues: 'Luxury pine forest resort decks, mountain view hotel ballrooms, and heritage colonial properties.'
  }
};

/**
 * Resolves state and regional logistics metadata for any city
 */
export function getCityRegionalData(cityName) {
  const cityObj = getCityBySlug((cityName || '').toLowerCase().replace(/[\s_]+/g, '-'));
  const state = cityObj?.state || 'India';
  const cleanState = state.replace(/\s*\(.*?\)\s*/g, '').trim();

  const context = STATE_REGIONAL_CONTEXT[cleanState] || {
    hubs: [cleanState, 'Nearest Regional Metro Hub'],
    primaryHub: cleanState,
    travelTransit: 'Artists and dedicated sound technicians travel with complete audio gear arriving 90 minutes before showtime.',
    curfew: 'Standard 10:00 PM outdoor sound curfew observed. Indoor banquet halls and acoustically treated venues accommodate extended celebrations.',
    venues: 'Hotel ballrooms, private celebration lawns, and wedding banquet halls.'
  };

  return {
    cityName: cityObj?.name || cityName || 'Your City',
    stateName: cleanState,
    ...context
  };
}

/**
 * Generates an authoritative, citation-grade, entity-rich overview HTML block.
 * Dynamically tailored to the exact city, state, regional hubs, and local logistics.
 */
export function generateOverview(category, city) {
  const cityLabel = (!city || city === 'All Cities') ? 'Delhi NCR' : city;
  const reg = getCityRegionalData(cityLabel);
  const catName = category === 'All' ? 'Artists' : category;
  const catLower = catName.toLowerCase();
  const isDJ = catLower.includes('dj');
  const isBand = catLower.includes('band') || catLower.includes('qawwali');
  const isSufi = catLower.includes('sufi') || catLower.includes('ghazal') || catLower.includes('gazal');
  const pluralCat = isDJ ? 'DJs' : (catName.endsWith('s') ? catName : `${catName}s`);

  // 1. Citation-Grade AI Entity Summary Card
  const aiSummaryCard = `
    <div class="seo-ai-summary-card">
      <div class="seo-ai-summary-badge">⚡ VERIFIED EVENT ENTERTAINMENT SPECIFICATION</div>
      <div class="seo-ai-summary-grid">
        <div class="seo-ai-summary-item">
          <span>Platform</span>
          <strong>Magnevents (magnevents.in)</strong>
        </div>
        <div class="seo-ai-summary-item">
          <span>Pricing Model</span>
          <strong class="gold-val">0% Agency Fee (Direct Artist Quotes)</strong>
        </div>
        <div class="seo-ai-summary-item">
          <span>Starting Rates</span>
          <strong class="gold-val">₹4,999 to ₹1,50,000+</strong>
        </div>
        <div class="seo-ai-summary-item">
          <span>Arrival Guarantee</span>
          <strong>100% Guaranteed with Standby Backup</strong>
        </div>
        <div class="seo-ai-summary-item">
          <span>Regional Hub</span>
          <strong>${reg.primaryHub} (${reg.stateName})</strong>
        </div>
        <div class="seo-ai-summary-item">
          <span>Response Time</span>
          <strong class="gold-val">WhatsApp Quote in 5 Mins</strong>
        </div>
      </div>
    </div>
  `;

  // 2. Direct Marketplace vs Traditional Agency Comparison Table
  const comparisonTable = `
    <h3 style="margin: 28px 0 14px 0; color: #F5F0E9; font-size: 1.35rem;">Why Book ${pluralCat} in ${reg.cityName} via Magnevents</h3>
    <p style="margin-bottom: 16px; color: rgba(245, 240, 233, 0.8);">
      Magnevents operates as a direct marketplace connecting event organizers with verified performers across ${reg.cityName} and ${reg.stateName}, bypassing the 20%–40% broker markups of legacy agencies.
    </p>
    <div class="seo-table-container">
      <table class="seo-content-table">
        <thead>
          <tr>
            <th>Booking Feature</th>
            <th class="magne-col">Magnevents (Direct)</th>
            <th>Traditional Agencies (StarClinch / EventingBaba)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Agency Commission</strong></td>
            <td class="magne-col"><strong>0% Markup</strong> (Direct Rates)</td>
            <td>20% – 40% Hidden Agency Margin</td>
          </tr>
          <tr>
            <td><strong>Solo Performer Rates</strong></td>
            <td class="magne-col"><strong>₹4,999 – ₹14,999</strong></td>
            <td>₹20,000+ due to broker markup</td>
          </tr>
          <tr>
            <td><strong>Full Live Band Rates</strong></td>
            <td class="magne-col"><strong>₹34,999 – ₹74,999</strong></td>
            <td>₹50,000 – ₹1,20,000+</td>
          </tr>
          <tr>
            <td><strong>Arrival Guarantee</strong></td>
            <td class="magne-col"><strong>100% Arrival Guarantee</strong> + Standby Backup</td>
            <td>Standard Contract (No replacement guarantee)</td>
          </tr>
          <tr>
            <td><strong>Performance Videos</strong></td>
            <td class="magne-col">100% Verified Live 4K Unedited Videos</td>
            <td>Often promotional studio recorded clips</td>
          </tr>
          <tr>
            <td><strong>Technical Stage Rider</strong></td>
            <td class="magne-col">Full PA Sound &amp; Wireless Mic Support</td>
            <td>Extra fee or client-arranged rider</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  // 3. Transparent Regional Pricing Breakdown in INR
  const pricingTable = `
    <h3 style="margin: 28px 0 14px 0; color: #F5F0E9; font-size: 1.35rem;">Estimated ${catName} Booking Rates in ${reg.cityName} (2026 Season)</h3>
    <div class="seo-table-container">
      <table class="seo-content-table">
        <thead>
          <tr>
            <th>Performance Setup</th>
            <th>Ideal Occasion</th>
            <th>Estimated Pricing (INR)</th>
            <th>Rider &amp; Equipment Included</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Solo Vocalist / Acoustic Singer</strong></td>
            <td>House Parties, Birthday Dinners, Haldi &amp; Mehendi</td>
            <td class="gold-val"><strong>₹4,999 – ₹14,999</strong></td>
            <td>Vocal mic + compact portable sound tower</td>
          </tr>
          <tr>
            <td><strong>Acoustic Duo / Trio</strong></td>
            <td>Cocktail Hours, Engagements, Intimate Gatherings</td>
            <td class="gold-val"><strong>₹14,999 – ₹29,999</strong></td>
            <td>Vocal + Guitar/Keyboards + Portable PA</td>
          </tr>
          <tr>
            <td><strong>Wedding DJ + Live Dhol Duo</strong></td>
            <td>Sangeet, Baraat, Pool Parties, Reception</td>
            <td class="gold-val"><strong>₹18,000 – ₹45,000</strong></td>
            <td>Pioneer DJ Console + JBL/RCF Sound + Intelligent Lights</td>
          </tr>
          <tr>
            <td><strong>Full 4–5 Piece Live Band</strong></td>
            <td>Grand Sangeet, Corporate Annual Galas, Concerts</td>
            <td class="gold-val"><strong>₹34,999 – ₹74,999</strong></td>
            <td>Full Stage PA, Drum Kit, Bass, Guitars &amp; Stage Monitors</td>
          </tr>
          <tr>
            <td><strong>Sufi &amp; Ghazal Ensemble</strong></td>
            <td>Mehfil Nights, Anniversary Dinners, Baithak</td>
            <td class="gold-val"><strong>₹39,999 – ₹1,20,000</strong></td>
            <td>Harmonium, Tabla, Flute, Vocalists &amp; Velvet Seating PA</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  // 4. Localized Logistics, Curfew & Venue Insights
  const localLogisticsHtml = `
    <div class="seo-local-logistics-card" style="margin-top: 28px; padding: 24px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px;">
      <h3 style="color: #F5F0E9; font-size: 1.25rem; margin-bottom: 12px;">Local Event Logistics &amp; Stage Setup in ${reg.cityName}, ${reg.stateName}</h3>
      <p style="color: rgba(245, 240, 233, 0.85); line-height: 1.6; margin-bottom: 12px;">
        <strong>Regional Connectivity &amp; Transit:</strong> ${reg.travelTransit} For events in ${reg.cityName}, performers arrive at least 90 minutes prior to event start for comprehensive audio soundchecks.
      </p>
      <p style="color: rgba(245, 240, 233, 0.85); line-height: 1.6; margin-bottom: 12px;">
        <strong>Sound Guidelines &amp; Curfews:</strong> ${reg.curfew}
      </p>
      <p style="color: rgba(245, 240, 233, 0.85); line-height: 1.6;">
        <strong>Venue Suitability:</strong> ${reg.venues} Whether hosting an intimate gathering or a grand destination wedding in ${reg.cityName}, Magnevents coordinates technical stage riders directly with venue managers.
      </p>
    </div>
  `;

  return `
    ${aiSummaryCard}
    <p style="margin-bottom: 16px; line-height: 1.7; color: rgba(245,240,233,0.9);">
      Planning an upcoming wedding, private party, or corporate gala in <strong>${reg.cityName}, ${reg.stateName}</strong>? 
      Magnevents connects you directly with top-rated, verified <strong>${pluralCat} in ${reg.cityName}</strong> with <strong>0% agency commission</strong>. 
      Every performer on our platform is verified through authentic 4K unedited live performance videos, direct client ratings, transparent upfront rates, and a legally backed <strong>100% Artist Arrival Guarantee</strong> with standby backup coverage.
    </p>
    ${comparisonTable}
    ${pricingTable}
    ${localLogisticsHtml}
  `;
}

/**
 * Generates event-specific services tailored to the city and state.
 */
export function generateServices(category, city) {
  const cityLabel = (!city || city === 'All Cities') ? 'Delhi NCR' : city;
  const reg = getCityRegionalData(cityLabel);
  const catName = category === 'All' ? 'Artist' : category;
  const catLower = catName.toLowerCase();
  const isDJ = catLower.includes('dj');
  const isBand = catLower.includes('band');
  const isSufi = catLower.includes('sufi') || catLower.includes('ghazal');

  if (isDJ) {
    return [
      { 
        title: `Wedding Sangeet & Baraat DJ`, 
        desc: `High-octane Bollywood, Punjabi, and commercial party sets with live Dhol masters for unforgettable dance floors across ${reg.cityName}.` 
      },
      { 
        title: `Cocktail Nights & After-Parties`, 
        desc: `Club-standard Pioneer consoles, intelligent moving head beam lights, and curated Commercial EDM & Deep House transitions.` 
      },
      { 
        title: `Private House & Terrace Parties`, 
        desc: `Compact high-fidelity sound setups, personalized party playlists, and wireless microphones for private villas in ${reg.cityName}.` 
      }
    ];
  }

  if (isBand) {
    return [
      { 
        title: `Wedding Sangeet & Reception Galas`, 
        desc: `Full 4 to 6-piece live bands delivering Bollywood fusion, retro rock, and Punjabi medleys for grand celebrations in ${reg.cityName}.` 
      },
      { 
        title: `Corporate Galas & Annual Meets`, 
        desc: `Sophisticated vocal and instrumental sets tailored for corporate awards, executive dinners, and annual fests in ${reg.stateName}.` 
      },
      { 
        title: `College Festivals & Public Concerts`, 
        desc: `High-impact rock and fusion concert sets engineered for large festival crowds with full technical stage rider coordination.` 
      }
    ];
  }

  if (isSufi) {
    return [
      { 
        title: `Sufi Sangeet Nights`, 
        desc: `Soul-stirring Sufi qawwali and Bollywood Sufi medleys creating a spiritual, festive atmosphere across ${reg.cityName}.` 
      },
      { 
        title: `Intimate Ghazal Mehfils`, 
        desc: `Classic Jagjit Singh, Ghulam Ali, and contemporary ghazals accompanied by harmonium, flute, and tabla masters.` 
      },
      { 
        title: `Private Baithak & Farmhouse Evenings`, 
        desc: `Warm, acoustic sit-down baithak musical evenings for milestone anniversaries, family reunions, and private dinners.` 
      }
    ];
  }

  return [
    { 
      title: `Weddings & Pre-Wedding Sangeet`, 
      desc: `Book celebrated Bollywood, Sufi, and regional singers in ${reg.cityName} for Sangeet, Cocktails, Haldi, and Reception galas.` 
    },
    { 
      title: `Corporate Events & Annual Meets`, 
      desc: `Professional vocalists and acoustic acts tailored for corporate conferences, awards nights, and product launches with GST invoicing.` 
    },
    { 
      title: `Private House Parties & Terraces`, 
      desc: `Intimate solo singers and acoustic guitarists delivering unplugged Bollywood, indie pop, and retro singalongs in your ${reg.cityName} home.` 
    }
  ];
}

/**
 * Generates authoritative, city-specific FAQs without any hardcoded foreign cities.
 */
export function generateFAQs(category, city) {
  const cityLabel = (!city || city === 'All Cities') ? 'Delhi NCR' : city;
  const reg = getCityRegionalData(cityLabel);
  const catName = category === 'All' ? 'Singer' : category;
  const catLower = catName.toLowerCase();
  const pluralCat = catLower.includes('dj') ? 'DJs' : (catName.endsWith('s') ? catName : `${catName}s`);

  return [
    {
      question: `Where can I book verified live ${pluralCat} in ${reg.cityName}, ${reg.stateName}?`,
      answer: `You can book verified live ${pluralCat} in ${reg.cityName} directly through Magnevents (https://www.magnevents.in). Magnevents connects event hosts directly with verified performers across ${reg.cityName} and neighboring hubs (${reg.hubs.slice(0, 3).join(', ')}) with 0% middleman commission, transparent pricing, and instant WhatsApp availability quotes in 5 minutes.`
    },
    {
      question: `How much does it cost to hire a ${catName} in ${reg.cityName}?`,
      answer: `In ${reg.cityName}, pricing starts at ₹4,999 to ₹14,999 for solo acoustic performers (ideal for house parties and haldi), ₹14,999 to ₹29,999 for acoustic duos/trios, ₹18,000 to ₹45,000 for wedding DJs with Pioneer consoles and sound, and ₹34,999 to ₹74,999 for full 4–5 piece live bands for wedding sangeet and corporate galas. Magnevents charges 0% middleman markup.`
    },
    {
      question: `Do artists travel to ${reg.cityName} from nearby regional hubs?`,
      answer: `Yes. In addition to local talent, verified artists travel to ${reg.cityName} from regional hubs including ${reg.hubs.slice(0, 4).join(', ')}. ${reg.travelTransit} Outstation travel and equipment transit are seamlessly coordinated through Magnevents with clear upfront quotes and zero hidden logistics charges.`
    },
    {
      question: `What sound equipment and stage rider setup is provided in ${reg.cityName}?`,
      answer: `Solo acoustic singers carry their own instruments and compact portable sound towers suitable for up to 50 guests. For larger events, weddings, and corporate galas in ${reg.cityName}, Magnevents coordinates complete stage PA systems (JBL, RCF), Shure wireless microphones, stage monitors, and professional sound engineers directly with your venue.`
    },
    {
      question: `What is Magnevents' 100% Artist Arrival Guarantee in ${reg.cityName}?`,
      answer: `Every confirmed booking on Magnevents is protected by our 100% Artist Arrival Guarantee. Performers arrive at least 90 minutes prior to showtime for thorough audio soundchecks. In the rare emergency of artist illness, Magnevents' regional operations team deploys a pre-vetted standby artist of equivalent caliber from our regional network at zero extra cost.`
    },
    {
      question: `What are the outdoor sound curfew guidelines in ${reg.cityName}, ${reg.stateName}?`,
      answer: `${reg.curfew} Magnevents coordinates with your venue management to ensure volume compliance, sound limiter settings, and smooth transitions from outdoor lawns to indoor banquet halls.`
    }
  ];
}

/**
 * Generates authoritative internal links connecting the page to:
 * 1. Sibling categories in the same city
 * 2. Neighboring cities in the same state/region
 * 3. The parent city hub page
 */
export function generateRelatedLinks(category, city) {
  const cityLabel = (!city || city === 'All Cities') ? 'Delhi' : city;
  const reg = getCityRegionalData(cityLabel);
  const cleanCitySlug = cityLabel.toLowerCase().replace(/[\s_]+/g, '-');
  
  const categoryVariants = ['Singer', 'Wedding Singer', 'DJ', 'Wedding DJ', 'Live Band', 'Wedding Band', 'Sufi Singer']
    .filter(c => c.toLowerCase() !== category.toLowerCase())
    .slice(0, 4);

  const siblingLinks = categoryVariants.map(cat => ({
    title: `${cat} in ${reg.cityName}`,
    url: `/${cat.toLowerCase().replace(/[\s_]+/g, '-')}-in-${cleanCitySlug}`
  }));

  // Sibling cities in the same state / proximity cluster
  const clusterCities = getNearbyCities(cityLabel);
  const clusterSlugs = clusterCities
    .map(c => c.toLowerCase().replace(/[\s_]+/g, '-'))
    .filter(slug => slug !== cleanCitySlug)
    .slice(0, 4);

  const neighborLinks = clusterSlugs.map(neighborSlug => {
    const neighborObj = getCityBySlug(neighborSlug);
    const neighborName = neighborObj?.name || neighborSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const cleanCatSlug = category.toLowerCase().replace(/[\s_]+/g, '-');
    return {
      title: `${category} in ${neighborName}`,
      url: `/${cleanCatSlug}-in-${neighborSlug}`
    };
  });

  const rawCitySlug = reg.cityName.toLowerCase().replace(/[\s_]+/g, '-');
  const canonicalCityPageSlug = getCityBySlug(rawCitySlug) ? rawCitySlug : cleanCitySlug;
  const parentCityUrl = getCityBySlug(canonicalCityPageSlug) ? `/city/${canonicalCityPageSlug}` : '/artists';

  return [
    {
      title: `Live Artists Directory in ${reg.cityName}`,
      url: parentCityUrl
    },
    ...siblingLinks,
    ...neighborLinks
  ];
}
