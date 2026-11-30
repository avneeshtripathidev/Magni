/**
 * MASTER OCCASION, WEDDING, PRIVATE PARTY & FESTIVAL REGISTRY
 * For Magnevents (https://www.magnevents.in)
 * 
 * Defines high-intent occasion clusters for programmatic SEO expansion across
 * Tier 1, Tier 2, and Tier 3 Indian cities.
 * 
 * ZERO DELETION POLICY: Retains all existing categories and additive mappings.
 */

export type OccasionCluster = 
  | 'wedding'
  | 'private-party'
  | 'year-end'
  | 'festival'
  | 'corporate';

export interface OccasionPricing {
  minPrice: number;
  maxPrice: number;
  typicalDurationHours: number;
  startingPriceLabel: string;
}

export interface OccasionFAQ {
  question: string;
  answer: string;
}

export interface OccasionSeoTemplates {
  titleTemplate: string;
  metaDescriptionTemplate: string;
  h1Template: string;
}

export interface MasterOccasion {
  slug: string;
  name: string;
  shortName: string;
  cluster: OccasionCluster;
  idealPerformers: string[];
  pricing: OccasionPricing;
  soundCurfewInfo: string;
  logisticsChecklist: string[];
  faqs: OccasionFAQ[];
  seoTemplates: OccasionSeoTemplates;
  activeMonths: number[]; // 1 = Jan, 12 = Dec (empty = year-round)
  peakWindow?: { startMonth: number; startDay: number; endMonth: number; endDay: number };
  relatedOccasions: string[];
}

export const MASTER_OCCASIONS: MasterOccasion[] = [
  // =========================================================================
  // CLUSTER 1: COMPLETE INDIAN WEDDING RITUAL MATRIX
  // =========================================================================
  {
    slug: 'roka',
    name: 'Roka & Engagement Ceremony',
    shortName: 'Roka',
    cluster: 'wedding',
    idealPerformers: ['Singer', 'Acoustic Duo', 'Flutist', 'Violinist', 'Anchor'],
    pricing: {
      minPrice: 9999,
      maxPrice: 45000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹9,999'
    },
    soundCurfewInfo: 'Roka ceremonies held at banquet halls or hotels must adhere to the 10:00 PM indoor sound curfew. Acoustic and soft instrumental setups are recommended after 10 PM.',
    logisticsChecklist: [
      'Dedicated microphone setup for ring ceremony announcements',
      'Soft background sound system with wireless lapel mic for the anchor',
      'Artist green room access 45 minutes prior to guest arrival',
      'Clean 220V power point near the stage area'
    ],
    faqs: [
      {
        question: 'What kind of music is best suited for a Roka or Engagement ceremony?',
        answer: 'Acoustic Bollywood unplugged singers, soft ghazal vocalists, or solo instrumentalists (violinist, flutist) are ideal for creating an elegant, welcoming ambiance during guest arrivals and ring exchange.'
      },
      {
        question: 'Can the artist customize songs for the ring exchange moment?',
        answer: 'Yes, our verified artists happily curate personalized tracks for the couple’s entrance and the ring ceremony moment with advance notice.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Singers & Artists for Roka Ceremony in {City} | Magnevents',
      metaDescriptionTemplate: 'Book verified live singers, acoustic duos, and anchors for your Roka & engagement in {City} from {StartingPrice}. Direct artist booking with 0% middleman fees.',
      h1Template: 'Live Artists & Entertainment for Roka in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['haldi', 'mehendi', 'sangeet', 'cocktail', 'reception']
  },
  {
    slug: 'haldi',
    name: 'Haldi Ceremony & Phoolon Ki Holi',
    shortName: 'Haldi',
    cluster: 'wedding',
    idealPerformers: ['Live Dhol', 'Folk Singer', 'Acoustic Band', 'DJ', 'Anchor'],
    pricing: {
      minPrice: 12000,
      maxPrice: 55000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹12,000'
    },
    soundCurfewInfo: 'Haldi events are typically daytime rituals (10:00 AM – 3:00 PM). Ensure outdoor lawn volume is maintained within local municipal daytime limits (55 dB).',
    logisticsChecklist: [
      'Water/turmeric-protected staging area separated from splash zones',
      'Covered canopy for DJ console and electronic instruments to prevent direct sunlight overheating',
      'Dual live Punjabi dhol players for the ceremonial entry',
      'Wireless handheld mics for interactive family boliyan'
    ],
    faqs: [
      {
        question: 'How do live artists handle turmeric or water splashes during Haldi?',
        answer: 'Artists perform from a raised, covered dry zone safe from colors and splashes while keeping high-energy engagement with wireless gear.'
      },
      {
        question: 'Can we book live Dhol players along with a singer for Haldi in {City}?',
        answer: 'Yes! Magnevents offers seamless combos featuring live Punjabi dhol teams with energetic Bollywood & folk singers.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Haldi Ceremony Singers & Live Dhol in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire top-rated Haldi ceremony singers, live dhol players, and DJs in {City} starting at {StartingPrice}. 100% Artist Arrival Guarantee with zero markup.',
      h1Template: 'Live Haldi Ceremony Singers & Dhol in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['mehendi', 'sangeet', 'roka', 'wedding-reception']
  },
  {
    slug: 'mehendi',
    name: 'Mehendi Ceremony & Ladies Sangeet',
    shortName: 'Mehendi',
    cluster: 'wedding',
    idealPerformers: ['Folk Singer', 'Bollywood Singer', 'Acoustic Band', 'Anchor', 'DJ'],
    pricing: {
      minPrice: 11000,
      maxPrice: 60000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹11,000'
    },
    soundCurfewInfo: 'Mehendi rituals extending into the evening must lower outdoor amplification by 10:00 PM per Supreme Court guidelines, transitioning to acoustic or indoor dance sound.',
    logisticsChecklist: [
      'Warm stage lighting and comfortable seating for acoustic performers',
      'Interactive female anchor / emcee for family games and boliyan',
      'PA system with twin wireless mics for family sing-alongs',
      'Sound check completed 1 hour before mehendi application begins'
    ],
    faqs: [
      {
        question: 'What songs do Mehendi singers perform in {City}?',
        answer: 'Performers specialize in traditional wedding folk, Punjabi Tappe, Rajasthani Ghoomar, Bollywood Mehendi anthems (Kabira, London Thumakda, Lathe Di Chadar), and unplugged retro hits.'
      },
      {
        question: 'Does the artist bring their own sound system?',
        answer: 'You can choose between artist-only booking (if your decorator provides audio) or a complete turn-key artist + sound package.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Mehendi Ceremony Singers & Live Bands in {City} | Magnevents',
      metaDescriptionTemplate: 'Book popular Mehendi singers, ladies sangeet artists, and folk performers in {City} from {StartingPrice}. Verified availability with instant quotes.',
      h1Template: 'Live Mehendi Singers & Ladies Sangeet in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['haldi', 'sangeet', 'cocktail', 'reception']
  },
  {
    slug: 'sangeet',
    name: 'Sangeet Sandhya & Grand Dance Night',
    shortName: 'Sangeet',
    cluster: 'wedding',
    idealPerformers: ['Live band', 'Bollywood Singer', 'DJ', 'Anchor', 'Dhol'],
    pricing: {
      minPrice: 19999,
      maxPrice: 180000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹19,999'
    },
    soundCurfewInfo: 'Strict 10:00 PM cutoff applies to open-air banquet lawns. Indoor soundproof ballrooms allow high-energy DJ and live band performances to continue past midnight.',
    logisticsChecklist: [
      'Minimum 16x12 ft stage with drum riser for full live band setup',
      'Digital sound mixer (16+ channels) with in-ear monitor support',
      'Stage monitors and intelligent stage lighting (sharpies, LED par cans)',
      'Direct line-in connectivity for laptop/phone for family choreography tracks'
    ],
    faqs: [
      {
        question: 'Can the Sangeet live band coordinate with family choreography dances?',
        answer: 'Yes! Our artists can either play live for family dance sequences or seamlessly pause for DJ playback of pre-mixed choreography audio.'
      },
      {
        question: 'How early does the live band arrive for sound check?',
        answer: 'Band technical teams arrive 3 hours in advance to sound check all instruments and line levels before guests arrive.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Best Sangeet Live Bands & Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book energetic Sangeet live bands, Bollywood singers, and wedding DJs in {City} from {StartingPrice}. Direct artist booking with 100% Artist Arrival Guarantee.',
      h1Template: 'Best Sangeet Live Bands & Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['cocktail', 'mehendi', 'wedding-reception', 'baraat']
  },
  {
    slug: 'cocktail',
    name: 'Cocktail Party & Pre-Wedding Bash',
    shortName: 'Cocktail',
    cluster: 'wedding',
    idealPerformers: ['DJ', 'Live band', 'Saxophonist', 'Western Vocalist', 'Rapper'],
    pricing: {
      minPrice: 18000,
      maxPrice: 150000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹18,000'
    },
    soundCurfewInfo: 'Venues with indoor club or banquet setups are ideal for cocktail nights to run unrestricted deep house, commercial, and techno sets until late.',
    logisticsChecklist: [
      'Club-standard DJ console (Pioneer CDJ-3000 / DJM-900NXS2 or equivalent)',
      'Subwoofers (minimum dual 18-inch) for punchy electronic and commercial bass',
      'Wireless saxophonist mic system for roaming crowd interaction',
      'Haze/smoke machine and moving head stage lighting'
    ],
    faqs: [
      {
        question: 'Can we book a live Saxophonist to perform with the DJ for a Cocktail night?',
        answer: 'Yes! The DJ + Live Saxophone / Percussionist hybrid act is one of our most popular cocktail formats across Indian metro and destination wedding cities.'
      },
      {
        question: 'Can the DJ play both English commercial and high-energy Punjabi Bollywood?',
        answer: 'Our cocktail DJs specialize in multi-genre sets starting from lounge deep house to peak-hour Bollywood-Punjabi EDM remixes.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Cocktail Party DJs & Live Bands in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire premium cocktail party DJs, live bands, and live saxophonists in {City} starting at {StartingPrice}. 0% middleman markup, instant direct quotes.',
      h1Template: 'Cocktail Party DJs & Live Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'bachelor-party', 'wedding-reception']
  },
  {
    slug: 'bachelor-party',
    name: 'Bachelor & Bachelorette Party',
    shortName: 'Bachelor Party',
    cluster: 'wedding',
    idealPerformers: ['DJ', 'Rapper', 'Standup Comedian', 'Acoustic Singer'],
    pricing: {
      minPrice: 15000,
      maxPrice: 90000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'For private villas, farmhouses, and rooftop suites, keep open-air volume reasonable after 10 PM or move into sound-insulated indoor lounges.',
    logisticsChecklist: [
      'Compact high-output portable sound system (JBL PRX or equivalent)',
      'Bluetooth & auxiliary backup connectivity',
      'Wireless microphones for party games and toasts',
      'Private artist lounge space'
    ],
    faqs: [
      {
        question: 'Can we hire a standup comedian for an intimate bachelor party in {City}?',
        answer: 'Yes! We have curated standup comedians who perform exclusive, hilarious private-group roast sets for bachelor/bachelorette gatherings.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Bachelor & Bachelorette Party DJs in {City} | Magnevents',
      metaDescriptionTemplate: 'Book high-energy DJs, rappers, and performers for bachelor and bachelorette parties in {City} from {StartingPrice}. Instant verified booking.',
      h1Template: 'Bachelor & Bachelorette Party Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['cocktail', 'house-party', 'pool-party']
  },
  {
    slug: 'baraat',
    name: 'Wedding Baraat & Dhol Procession',
    shortName: 'Baraat',
    cluster: 'wedding',
    idealPerformers: ['Live Dhol', 'Brass Band', 'Mobile DJ / Sound Truck', 'Singer'],
    pricing: {
      minPrice: 15000,
      maxPrice: 75000,
      typicalDurationHours: 2.5,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Local police and traffic guidelines require permissions for road processions. Volume must comply with transit decibel laws.',
    logisticsChecklist: [
      'Mobile power generator for moving sound setup / DJ trolley',
      'Illuminated traditional attire for Punjabi dhol squad',
      'Clear procession route coordinated with wedding planner',
      'Hydration and staging point at venue entry gate'
    ],
    faqs: [
      {
        question: 'How many dhol players are recommended for a grand wedding Baraat?',
        answer: 'For 100-300 guests, a 4-to-6 member live Punjabi dhol squad paired with a mobile sound console creates the perfect energetic entrance.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Wedding Baraat Live Dhol & Brass Band in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire thunderous Punjabi dhol players and brass bands for your wedding Baraat in {City} from {StartingPrice}. Authentic live beats, guaranteed on-time arrival.',
      h1Template: 'Wedding Baraat Live Dhol & Procession in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['varmala', 'sangeet', 'pheras']
  },
  {
    slug: 'varmala',
    name: 'Varmala & Jaimala Ceremony',
    shortName: 'Varmala',
    cluster: 'wedding',
    idealPerformers: ['Classical Flutist', 'Violinist', 'Sitarist', 'Acoustic Singer', 'Choir'],
    pricing: {
      minPrice: 12000,
      maxPrice: 50000,
      typicalDurationHours: 2,
      startingPriceLabel: '₹12,000'
    },
    soundCurfewInfo: 'Ceremonial audio should be piped clearly to stage monitors and main PA without echo, complying with hall acoustic limits.',
    logisticsChecklist: [
      'Synchronized audio cues with stage hydraulic / pyrotechnic entries',
      'High-grade condenser mics for delicate Indian classical instruments',
      'Dedicated monitor mix for ceremonial stage',
      'Direct line out for wedding videography feed'
    ],
    faqs: [
      {
        question: 'Can the violinist play live theme music during the couple’s Varmala entry?',
        answer: 'Yes! Live symphony violinists and flutists playing royal cinematic tracks (like Jodha Akbar, Din Shagna Da, or Bollywood love themes) make the Jaimala unforgettable.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Violinists & Flutists for Varmala in {City} | Magnevents',
      metaDescriptionTemplate: 'Book royal live violinists, flutists, and symphony artists for your Varmala ceremony in {City} from {StartingPrice}. Direct rates with 0% middleman fees.',
      h1Template: 'Live Symphony & Varmala Artists in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['baraat', 'pheras', 'wedding-reception']
  },
  {
    slug: 'pheras',
    name: 'Wedding Pheras & Mandap Rituals',
    shortName: 'Pheras',
    cluster: 'wedding',
    idealPerformers: ['Vedic Chanting Group', 'Flutist', 'Santur / Sitarist', 'Sufi Singer'],
    pricing: {
      minPrice: 15000,
      maxPrice: 65000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Night pheras occurring post-10 PM must use soft indoor/mandap-focused amplification so rituals proceed serenely without violating local neighborhood sound limits.',
    logisticsChecklist: [
      'Low-volume, high-clarity sound system focused strictly around the Mandap',
      'Traditional floor seating (gaddi/chowki) with clean white linen for musicians',
      'Dedicated microphone for the Pandit/Priest seamlessly mixed with live background ragas',
      'Earthing-protected power wiring near the ritual sacred fire area'
    ],
    faqs: [
      {
        question: 'Can the classical musicians explain the meaning of the 7 Pheras through music?',
        answer: 'Yes! Our Vedic musical groups provide soothing musical explanations of the 7 vows accompanied by live santoor, flute, and soulful shlokas.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Pheras Musical Group & Classical Artists in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire soulful live flutists, sitarists, and Vedic musical troupes for wedding Pheras in {City} starting at {StartingPrice}. Pure spiritual elegance.',
      h1Template: 'Wedding Pheras & Mandap Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['varmala', 'wedding-reception', 'roka']
  },
  {
    slug: 'wedding-reception',
    name: 'Grand Wedding Reception',
    shortName: 'Reception',
    cluster: 'wedding',
    idealPerformers: ['Symphony Band', 'Bollywood Singer', 'Ghazal Artist', 'DJ', 'Anchor'],
    pricing: {
      minPrice: 22000,
      maxPrice: 250000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹22,000'
    },
    soundCurfewInfo: 'Reception banquets hosted in 5-star ballrooms are fully soundproofed. For outdoor lawns, stage amplification must transition to ambient levels by 10:00 PM.',
    logisticsChecklist: [
      'Grand stage setup with dynamic backdrops and balanced acoustic treatment',
      'Dual wireless handheld microphones for family felicitations and speeches',
      'Dedicated audio technician throughout the evening',
      'Vocal and instrument sound checks completed 2 hours prior to guest arrival'
    ],
    faqs: [
      {
        question: 'What is the best entertainment format for a formal wedding reception in {City}?',
        answer: 'A multi-part flow works best: live acoustic / instrumental jazz or violin during guest welcome and cocktails, followed by a headline Bollywood/Sufi live band, concluding with a DJ dance set.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Wedding Reception Live Bands & Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book prestigious live bands, Bollywood vocalists, and reception anchors in {City} from {StartingPrice}. Guaranteed artist arrival and direct transparent pricing.',
      h1Template: 'Grand Wedding Reception Live Bands & Artists in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'cocktail', 'sufi-night']
  },
  {
    slug: 'sufi-night',
    name: 'Sufi & Qawwali Wedding Night',
    shortName: 'Sufi Night',
    cluster: 'wedding',
    idealPerformers: ['Sufi Rock Band', 'Qawwali Troupe', 'Ghazal Singer', 'Harmonium & Tabla Artists'],
    pricing: {
      minPrice: 25000,
      maxPrice: 200000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹25,000'
    },
    soundCurfewInfo: 'For Sham-e-Sufi outdoor setups, sound must be directed inward with directional line-array speakers to maximize acoustic warmth while respecting residential sound norms.',
    logisticsChecklist: [
      'Traditional Baithak floor stage setup or raised low-height acoustic platform',
      'Minimum 8 mic inputs for harmonium, tabla, dholak, chorus, and lead Sufi vocalists',
      'Warm ambient lighting (Moroccan lamps or candle-style LEDs)',
      'High-grade vocal compression and reverb processing on master mixer'
    ],
    faqs: [
      {
        question: 'Which popular Sufi and Qawwali songs do bands perform?',
        answer: 'Bands perform timeless classics by Nusrat Fateh Ali Khan, Rahat Fateh Ali Khan, Abida Parveen, and Kailash Kher, including Kun Faya Kun, Chaap Tilak, Afreen Afreen, Dama Dam Mast Qalandar, and Nit Khair Manga.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Sufi Rock Bands & Qawwali Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book enchanting Sufi rock bands and authentic Qawwali troupes in {City} from {StartingPrice}. Direct booking with 0% agency commission.',
      h1Template: 'Sufi & Qawwali Wedding Nights in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'wedding-reception', 'cocktail']
  },
  {
    slug: 'ring-ceremony',
    name: 'Ring Ceremony & Engagement Gala',
    shortName: 'Ring Ceremony',
    cluster: 'wedding',
    idealPerformers: ['Acoustic Duo', 'Bollywood Singer', 'Violinist', 'Pianist', 'Anchor'],
    pricing: { minPrice: 12000, maxPrice: 65000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Indoor banquet halls and hotel ballrooms enforce standard 10:00 PM sound guidelines; soft romantic acoustic entries elevate the moment.',
    logisticsChecklist: ['Grand piano or keyboard line-in', 'Dedicated wireless microphone for couple vows', 'Live violin cue for ring exchange', 'Warm stage lighting'],
    faqs: [
      { question: 'Can the violinist play customized live theme music during the couple’s ring exchange in {City}?', answer: 'Yes! Our verified violinists and acoustic duos coordinate directly with the event anchor to play your chosen romantic soundtrack during the exact ring exchange moment.' },
      { question: 'What is the ideal music setup for an engagement ring ceremony in {City}?', answer: 'An acoustic unplugged trio or romantic Bollywood vocalist with a pianist creates an elegant, unforgettable ambiance for family and guests.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Ring Ceremony Singers & Musicians in {City} | Magnevents',
      metaDescriptionTemplate: 'Book top live singers, violinists, and acoustic duos for your Ring Ceremony in {City} starting from {StartingPrice}. 0% middleman commission and 100% arrival guarantee.',
      h1Template: 'Live Ring Ceremony Singers & Musicians in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['roka', 'sangeet', 'cocktail', 'wedding-reception']
  },
  {
    slug: 'tilak-sagai',
    name: 'Tilak & Sagai Ceremony',
    shortName: 'Tilak & Sagai',
    cluster: 'wedding',
    idealPerformers: ['Traditional Shehnai & Sitar', 'Folk Singer', 'Vocalist', 'Harmonium & Tabla'],
    pricing: { minPrice: 10000, maxPrice: 50000, typicalDurationHours: 3, startingPriceLabel: '₹10,000' },
    soundCurfewInfo: 'Auspicious daytime or twilight ritual. Directional acoustic sound ensures clarity for sacred chants and traditional family blessings.',
    logisticsChecklist: ['Carpeted traditional baithak stage', 'Vocal and harmonium condenser microphones', 'Traditional floral backdrop audio integration', 'Dedicated pandit mic'],
    faqs: [
      { question: 'What classical or folk instruments are best for a Tilak ceremony in {City}?', answer: 'Live Shehnai, Sitar, Flute, and traditional Harmonium-Tabla duos performing auspicious morning/evening ragas are most popular.' },
      { question: 'Can the folk singers perform traditional Tilak and Sagai geet?', answer: 'Yes! Our verified folk singers specialize in traditional regional Tilak and Sagai songs celebrating the union of both families.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Tilak & Sagai Ceremony Musicians in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire soulful Shehnai, Sitar, and folk vocalists for Tilak & Sagai ceremonies in {City} from {StartingPrice}. Authentic live tradition, verified performers.',
      h1Template: 'Tilak & Sagai Ceremony Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['roka', 'ring-ceremony', 'pheras', 'baraat']
  },
  {
    slug: 'mayra-mamera',
    name: 'Mayra, Mamera & Marwari Bhaat Ceremony',
    shortName: 'Mayra & Bhaat',
    cluster: 'wedding',
    idealPerformers: ['Rajasthani Folk Troupe', 'Live Dholak & Chang Players', 'Marwari Folk Singer', 'Anchor'],
    pricing: { minPrice: 14000, maxPrice: 70000, typicalDurationHours: 3, startingPriceLabel: '₹14,000' },
    soundCurfewInfo: 'High-energy daytime ritual (11:00 AM – 4:00 PM). Outdoor lawn decibel levels maintained within permissible civic guidelines.',
    logisticsChecklist: ['Acoustic amplification for traditional Chang and Dholak', 'Wireless lapel mic for maternal uncle welcome announcements', 'Traditional Rajasthani costume ensemble', 'Flower shower audio sync'],
    faqs: [
      { question: 'Which traditional songs are performed during Mayra and Bhaat in {City}?', answer: 'Artists perform authentic Marwari Bhaat geet (Beera Bhaat Bharan Ne Aayo, Bhaat Nuota, and traditional Rajasthani folk anthems) with live Chang and Dholak.' },
      { question: 'Do the performers provide traditional Rajasthani attire and cultural props?', answer: 'Yes, our folk artists perform in authentic royal Rajasthani turbans and traditional attire to enrich your cultural rituals.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Mayra & Bhaat Ceremony Folk Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book authentic Marwari Mayra, Mamera, and Bhaat ceremony folk singers and Chang players in {City} from {StartingPrice}. 100% arrival guarantee.',
      h1Template: 'Mayra & Bhaat Ceremony Live Folk Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['haldi', 'mehendi', 'sangeet', 'wedding-reception']
  },
  {
    slug: 'jaggo-night',
    name: 'Jaggo Night & Punjabi Wedding Sangeet',
    shortName: 'Jaggo Night',
    cluster: 'wedding',
    idealPerformers: ['Punjabi Folk Singer', 'Live Dhol Squad', 'Gidha & Bhangra Troupe', 'DJ'],
    pricing: { minPrice: 18000, maxPrice: 85000, typicalDurationHours: 4, startingPriceLabel: '₹18,000' },
    soundCurfewInfo: 'Outdoor village or resort lawn processions transition to indoor soundproof banquet halls after 10:00 PM for nonstop celebration.',
    logisticsChecklist: ['Illuminated brass Jaggo urn coordination', 'High-output wireless roaming mics for Boliyan singing', 'Dual live Punjabi dhol players with heavy bass beats', 'Floor monitors for folk dancers'],
    faqs: [
      { question: 'What is included in a Jaggo Night entertainment booking in {City}?', answer: 'Our complete Jaggo package includes live Punjabi folk singers for Boliyan and Tappe, traditional illuminated Jaggo props, live Dhol players, and Gidha dancers.' },
      { question: 'Can the Dhol team coordinate with the family procession through the resort?', answer: 'Yes! The Dhol squad and live singers lead the entire family procession with high-energy Punjabi beats right to the main stage.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Jaggo Night Punjabi Singers & Dhol in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire top Punjabi Jaggo singers, live Dhol players, and Gidha troupes in {City} starting at {StartingPrice}. Thunderous beats, 0% middleman fees.',
      h1Template: 'Live Jaggo Night Punjabi Singers & Dhol in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'mehendi', 'baraat', 'cocktail']
  },
  {
    slug: 'garba-night',
    name: 'Pre-Wedding Garba & Dandiya Night',
    shortName: 'Garba & Dandiya',
    cluster: 'wedding',
    idealPerformers: ['Live Garba Band', 'Gujarati Folk Singer', 'Dholak & Shenhai Artists', 'DJ'],
    pricing: { minPrice: 20000, maxPrice: 120000, typicalDurationHours: 4, startingPriceLabel: '₹20,000' },
    soundCurfewInfo: 'Large open party plots operate under sound permissions until 10:00 PM; club banquet halls permit extended dancing.',
    logisticsChecklist: ['Circular 360-degree sound distribution for dancing circle', 'Dual percussionists (Dholak, Octapad, Dhol)', 'High-clarity vocal monitors for fast Sanedo tempo transitions', 'Wireless mics for chorus'],
    faqs: [
      { question: 'Can the Garba band transition from traditional Gujarati Garba to Bollywood dance numbers in {City}?', answer: 'Yes! Our premier Garba fusion bands perform authentic 2-Taali, 3-Taali, and Sanedo sets, followed by modern Bollywood-EDM dance tracks.' },
      { question: 'How much space is needed for the live Garba orchestra stage?', answer: 'A 16x12 ft raised stage accommodating 4 to 6 musicians with drums, octapad, keyboards, and singers ensures optimal acoustics for the dance circle.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Garba & Dandiya Live Band for Wedding in {City} | Magnevents',
      metaDescriptionTemplate: 'Book energetic live Garba bands, Gujarati folk vocalists, and Dandiya troupes in {City} from {StartingPrice}. Direct artist rates with 100% arrival guarantee.',
      h1Template: 'Pre-Wedding Garba & Dandiya Live Bands in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'mehendi', 'haldi', 'wedding-reception']
  },
  {
    slug: 'anand-karaj',
    name: 'Anand Karaj & Sikh Wedding Gurmat Sangeet',
    shortName: 'Anand Karaj',
    cluster: 'wedding',
    idealPerformers: ['Raagi Jatha', 'Classical Gurmat Sangeet Ensemble', 'Harmonium & Tabla Masters', 'Dilruba / Taus Artist'],
    pricing: { minPrice: 15000, maxPrice: 60000, typicalDurationHours: 3, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Serene morning Gurdwara or resort ceremony (9:00 AM – 1:00 PM) maintaining peaceful spiritual acoustic levels.',
    logisticsChecklist: ['Strictly serene, low-gain high-clarity microphones', 'Respectful traditional attire and head coverings for sound engineers', 'Pure acoustic classical instruments', 'White linen baithak seating'],
    faqs: [
      { question: 'What musical instruments are used during Anand Karaj Lavan in {City}?', answer: 'Traditional harmonium, tabla, and classical string instruments (Taus, Dilruba, or Sarangi) are played by certified Raagis for sacred Lavan hymns.' },
      { question: 'Can the Raagi Jatha perform at a destination resort wedding outside a Gurdwara?', answer: 'Yes, subject to the respectful installation of Sri Guru Granth Sahib Ji with complete maryada and protocol.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Raagi Jatha for Anand Karaj in {City} | Magnevents',
      metaDescriptionTemplate: 'Book revered Raagi Jathas, Gurmat Sangeet ensembles, and classical harmonium-tabla masters for Anand Karaj in {City} from {StartingPrice}. Pure spiritual devotion.',
      h1Template: 'Anand Karaj Gurmat Sangeet & Raagi Jatha in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['roka', 'sangeet', 'wedding-reception', 'pheras']
  },
  {
    slug: 'south-indian-wedding',
    name: 'South Indian Wedding, Muhurtham & Nadaswaram',
    shortName: 'Muhurtham & Classical',
    cluster: 'wedding',
    idealPerformers: ['Nadaswaram & Thavil Vidwans', 'Carnatic Classical Vocalists', 'Veena & Flute Artists', 'Mridangam Artist'],
    pricing: { minPrice: 15000, maxPrice: 80000, typicalDurationHours: 4, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Auspicious early morning Brahma Muhurtham (4:30 AM – 9:00 AM) and evening Oonjal rituals; acoustic brass and traditional temple percussion.',
    logisticsChecklist: ['High-fidelity dynamic mics for Nadaswaram brass bell', 'Floor-level seating riser with velvet white mats for vidwans', 'Continuous background ragas for sacred Kanyadaan rituals', 'Balanced acoustic mix'],
    faqs: [
      { question: 'Which traditional instruments are essential for a South Indian Muhurtham in {City}?', answer: 'A traditional Nadaswaram and Thavil duo (Mangala Vadhyam) is sacred and essential, accompanied by Carnatic vocalists or Veena-Flute for Oonjal ceremonies.' },
      { question: 'Can the classical musicians perform for both early morning Muhurtham and evening reception?', answer: 'Yes! Magnevents offers full-day packages combining traditional morning Nadaswaram with evening Carnatic fusion or acoustic violin concerts.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Nadaswaram & Classical Artists for Wedding in {City} | Magnevents',
      metaDescriptionTemplate: 'Book master Nadaswaram and Thavil vidwans, Carnatic classical vocalists, and Veena artists for weddings in {City} from {StartingPrice}. Sacred wedding music.',
      h1Template: 'South Indian Wedding & Muhurtham Musicians in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['varmala', 'pheras', 'wedding-reception', 'roka']
  },
  {
    slug: 'bengali-wedding',
    name: 'Bengali Wedding, Biye & Shubho Drishti',
    shortName: 'Bengali Biye',
    cluster: 'wedding',
    idealPerformers: ['Rabindra Sangeet Vocalist', 'Shehnai Maestro', 'Dhak Players', 'Flutist'],
    pricing: { minPrice: 12000, maxPrice: 60000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Evening rituals (Saat Paake Ghaura, Shubho Drishti, Sindoor Daan) adhering to indoor banquet sound standards.',
    logisticsChecklist: ['Traditional Dhak beats for Boron welcome and Sindoor Daan', 'Soulful Shehnai acoustics during auspicious lagna hours', 'Direct sound output for wedding cinematography', 'Condenser mic for Shankha/Ulu Dhvani'],
    faqs: [
      { question: 'What live music is played during a Bengali wedding ceremony in {City}?', answer: 'Traditional Shehnai melodies for Saat Paake Ghaura and Shubho Drishti, live Dhak players for grand Boron entry, and soulful Rabindra Sangeet vocalists for guest reception.' },
      { question: 'Can we book live Dhak players for the groom’s Boron welcome in {City}?', answer: 'Yes! Authentic Bengali Dhak players bring electrifying traditional rhythm to the Boron and wedding festivities.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Bengali Wedding Singers, Shehnai & Dhak in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire top Bengali wedding singers, Shehnai maestros, and live Dhak players in {City} starting at {StartingPrice}. Authentic cultural celebration.',
      h1Template: 'Bengali Wedding & Biye Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['varmala', 'pheras', 'wedding-reception', 'roka']
  },
  {
    slug: 'marathi-wedding',
    name: 'Marathi Lagna, Sakharpuda & Sanai-Chaughada',
    shortName: 'Marathi Lagna',
    cluster: 'wedding',
    idealPerformers: ['Sanai-Chaughada Troupe', 'Tutari Fanfare', 'Dhol Tasha Pathak', 'Natya Sangeet & Bhavgeet Singer'],
    pricing: { minPrice: 14000, maxPrice: 75000, typicalDurationHours: 3.5, startingPriceLabel: '₹14,000' },
    soundCurfewInfo: 'Daytime and twilight rituals; powerful acoustic traditional instruments (Tutari, Chaughada) welcoming guests.',
    logisticsChecklist: ['Ceremonial Tutari announcement for couple and VVIP arrivals', 'Traditional Sanai melodies during Antarpat and Mangalashtaka', 'Dedicated mic for Guruji mixed seamlessly with acoustic background', 'Floor seating for vocalists'],
    faqs: [
      { question: 'How is the Mangalashtaka moment accompanied by live music in {City}?', answer: 'Live Sanai-Chaughada and harmonium players synchronize delicate melodic flourishes with each sacred strophe of Mangalashtaka culminating in Akshata showers.' },
      { question: 'Can we hire a live Tutari team for royal guest welcomes in {City}?', answer: 'Yes! Traditional Maharashtrian Tutari players in royal costumes announce grand entries of the bride, groom, and family elders.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Marathi Wedding Sanai-Chaughada & Tutari in {City} | Magnevents',
      metaDescriptionTemplate: 'Book traditional Sanai-Chaughada, Tutari players, and Marathi wedding singers in {City} from {StartingPrice}. Direct verified booking with 100% arrival guarantee.',
      h1Template: 'Marathi Lagna & Sakharpuda Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'pheras', 'wedding-reception', 'roka']
  },
  {
    slug: 'christian-wedding',
    name: 'Christian Wedding Nuptials & Ballroom Reception',
    shortName: 'Christian Wedding',
    cluster: 'wedding',
    idealPerformers: ['Church Acoustic Choir', 'Saxophonist', 'Live Pop / Jazz Band', 'First Dance DJ', 'Emcee'],
    pricing: { minPrice: 18000, maxPrice: 110000, typicalDurationHours: 4, startingPriceLabel: '₹18,000' },
    soundCurfewInfo: 'Luxury hotel ballrooms and resort banquets support extended dinner music and lively dance floor sets.',
    logisticsChecklist: ['Smooth audio cueing for bride processional entrance', 'Wireless microphones for toastmaster and couple speeches', 'Curated Waltz and slow dance playlists for first dance', 'Multi-instrument stage sound for live band'],
    faqs: [
      { question: 'Can the band perform specific slow dance songs for our bridal first dance in {City}?', answer: 'Yes! Our live bands and DJs rehearse and perform your personalized bridal waltz and mother-son / father-daughter first dance songs with studio-grade audio perfection.' },
      { question: 'What entertainment is recommended for a Christian wedding reception in {City}?', answer: 'A charismatic English/multilingual emcee, a live 4-piece pop/jazz band playing retro and modern hits, followed by a DJ who keeps the dance floor packed all night.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Christian Wedding Live Bands & DJs in {City} | Magnevents',
      metaDescriptionTemplate: 'Book top live pop bands, saxophone artists, and reception DJs for Christian weddings in {City} from {StartingPrice}. 0% agency fees, instant verified quotes.',
      h1Template: 'Christian Wedding Live Bands, Singers & DJs in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['wedding-reception', 'cocktail', 'ring-ceremony']
  },
  {
    slug: 'nikah-walima',
    name: 'Nikah & Walima Reception',
    shortName: 'Nikah & Walima',
    cluster: 'wedding',
    idealPerformers: ['Sufi Rock Band', 'Qawwali Troupe', 'Ghazal Maestro', 'Santoor & Flutist'],
    pricing: { minPrice: 22000, maxPrice: 150000, typicalDurationHours: 4, startingPriceLabel: '₹22,000' },
    soundCurfewInfo: 'Evening Walima receptions in luxury banquet halls adhering to indoor decibel standards.',
    logisticsChecklist: ['Sufiana kalam and timeless Bollywood retro ghazal repertoires', 'Multichannel sound mixer for tabla, harmonium, and acoustic chorus', 'Elegant stage backdrop audio setup', 'Cordless mics for speeches'],
    faqs: [
      { question: 'What musical repertoire is performed during a Walima reception in {City}?', answer: 'Performers specialize in soulful Sufi music, classic ghazals of Mehdi Hassan and Jagjit Singh, and melodious romantic Bollywood unplugged medleys.' },
      { question: 'Can the performers provide dedicated seating baithak setups?', answer: 'Yes, our traditional ensembles provide elegant velvet carpeted baithak setups with ambient warm lighting.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Sufi Singers & Ghazal Artists for Walima in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire soulful Sufi bands, Qawwali troupes, and Ghazal maestros for Nikah & Walima receptions in {City} from {StartingPrice}. Direct artist booking with 0% markup.',
      h1Template: 'Nikah & Walima Live Music & Sufi Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sufi-night', 'wedding-reception', 'cocktail']
  },
  {
    slug: 'welcome-dinner',
    name: 'Pre-Wedding Welcome Dinner & Icebreaker',
    shortName: 'Welcome Dinner',
    cluster: 'wedding',
    idealPerformers: ['Acoustic Trio', 'Lounge Vocalist', 'Jazz Saxophonist', 'Flute & Sitar Fusion'],
    pricing: { minPrice: 12000, maxPrice: 55000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Ambient dinner music (7:30 PM – 11:00 PM) designed to encourage conversation among traveling wedding guests.',
    logisticsChecklist: ['Evenly distributed low-volume sound coverage across dining tables', 'Warm unplugged Bollywood retro and international acoustic tracks', 'Compact unobtrusive sound footprint', 'Soft mood lighting integration'],
    faqs: [
      { question: 'How is music curated for a pre-wedding welcome dinner in {City}?', answer: 'Music is kept at a comfortable acoustic conversational level featuring unplugged Bollywood retro, soft jazz, and soothing instrumental fusion.' },
      { question: 'Can the artists take guest song requests during the dinner?', answer: 'Yes! Acoustic singers happily take personalized song requests from family members and wedding guests at their tables.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Acoustic Singers for Wedding Welcome Dinner in {City} | Magnevents',
      metaDescriptionTemplate: 'Book charming acoustic singers, saxophonists, and lounge trios for wedding welcome dinners in {City} from {StartingPrice}. Relaxed elegant vibe, verified talent.',
      h1Template: 'Wedding Welcome Dinner Live Music & Acoustic Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['cocktail', 'sangeet', 'intimate-wedding', 'destination-wedding']
  },
  {
    slug: 'wedding-pool-party',
    name: 'Wedding Pool Party & Sundowner',
    shortName: 'Wedding Pool Party',
    cluster: 'wedding',
    idealPerformers: ['Tropical House DJ', 'Live Electronic Percussionist / Darbuka', 'Live Saxophonist', 'Anchor'],
    pricing: { minPrice: 16000, maxPrice: 90000, typicalDurationHours: 4, startingPriceLabel: '₹16,000' },
    soundCurfewInfo: 'Daytime pool celebration (1:00 PM – 6:00 PM); outdoor sun-safe stage canopy required.',
    logisticsChecklist: ['Water-resistant speaker placement around pool deck', 'Roaming wireless sax and electronic percussionist roaming among guests', 'High-energy summer party anthems and fun interactive party games', 'Protected power sockets'],
    faqs: [
      { question: 'What live acts are best suited for a wedding pool party in {City}?', answer: 'The DJ + Live Saxophone + Electronic Percussion (Darbuka/Dhol) trio is our top-booked act, creating a vibrant Ibiza-meets-Bollywood resort vibe.' },
      { question: 'Does the team bring water-safe sound equipment for poolside setups?', answer: 'Yes, our technical teams use water-resistant cabling and elevated consoles to guarantee 100% electrical safety around the pool.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Wedding Pool Party DJs & Percussionists in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire top pool party DJs, live saxophonists, and percussionists for wedding sundowners in {City} starting at {StartingPrice}. Instant quotes, 0% markup.',
      h1Template: 'Wedding Pool Party DJs & Live Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['cocktail', 'bachelor-party', 'sangeet', 'destination-wedding']
  },
  {
    slug: 'mata-ki-chowki-wedding',
    name: 'Wedding Mata Ki Chowki & Bhajan Sandhya',
    shortName: 'Chowki & Bhajan',
    cluster: 'wedding',
    idealPerformers: ['Devotional Bhajan Singer', 'Dholak & Harmonium Troupe', 'Chorus Vocalists', 'Flutist'],
    pricing: { minPrice: 12000, maxPrice: 65000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Evening devotional gathering (6:00 PM – 10:00 PM) invoking divine blessings before wedding celebrations commence.',
    logisticsChecklist: ['Sacred Darbar stage setup with pristine vocal monitors', 'Balanced acoustic mix for dholak, chimta, and harmonium', 'Traditional bhajan songbook including Bhents and Aarti', 'Floral stage audio aesthetics'],
    faqs: [
      { question: 'What devotional songs are performed during a pre-wedding Mata Ki Chowki in {City}?', answer: 'Artists perform soul-stirring Ganesh Vandana, Mata Ki Bhents, Shiv Aradhana, Radha-Krishna bhajans, and conclude with the grand Maha Aarti.' },
      { question: 'How early do the bhajan singers and sound team arrive?', answer: 'The technical crew arrives 2 hours before the Chowki to set up the holy Darbar stage, audio monitors, and soundcheck all instruments.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Mata Ki Chowki Singers for Wedding in {City} | Magnevents',
      metaDescriptionTemplate: 'Book renowned Bhajan singers and Mata Ki Chowki troupes for pre-wedding blessings in {City} from {StartingPrice}. Divine melodies, authentic devotion.',
      h1Template: 'Wedding Mata Ki Chowki & Bhajan Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['roka', 'tilak-sagai', 'pheras', 'haldi']
  },
  {
    slug: 'milni-ceremony',
    name: 'Milni & Baraat Welcoming Ceremony',
    shortName: 'Milni Ceremony',
    cluster: 'wedding',
    idealPerformers: ['Live Dhol Players', 'Shehnai Ensemble', 'Royal Brass Band', 'Welcome Anchor'],
    pricing: { minPrice: 10000, maxPrice: 45000, typicalDurationHours: 2, startingPriceLabel: '₹10,000' },
    soundCurfewInfo: 'Entry gate fanfare; coordinated high-energy live beats during family garland exchanges.',
    logisticsChecklist: ['Synchronized dhol crescendo as families meet and exchange floral malas', 'Portable battery or wireless PA for outdoor gate announcements', 'Traditional pagri and ceremonial dress', 'Rose petal shower coordination'],
    faqs: [
      { question: 'How is the live music coordinated during the Milni ceremony in {City}?', answer: 'As the Baraat arrives at the venue gates, live Shehnai and Dhol players build an exhilarating crescendo for each formal family introduction and garland exchange.' },
      { question: 'Can the Dhol squad stay to escort the groom from the entrance to the Mandap?', answer: 'Yes! Our Dhol players lead the procession from the arrival gate all the way to the Varmala stage and Mandap.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Milni Ceremony Dhol Players & Shehnai in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire energetic Dhol players, Shehnai artists, and royal brass bands for wedding Milni ceremonies in {City} from {StartingPrice}. Guaranteed on-time arrival.',
      h1Template: 'Milni & Baraat Welcoming Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['baraat', 'varmala', 'pheras', 'sangeet']
  },
  {
    slug: 'vidaai-ceremony',
    name: 'Vidaai & Doli Farewell Ceremony',
    shortName: 'Vidaai & Doli',
    cluster: 'wedding',
    idealPerformers: ['Soulful Shehnai Maestro', 'Santoor Artist', 'Sitar Player', 'Classical Vocalist'],
    pricing: { minPrice: 10000, maxPrice: 45000, typicalDurationHours: 1.5, startingPriceLabel: '₹10,000' },
    soundCurfewInfo: 'Quiet, emotional ritual at the conclusion of Pheras or Reception; gentle acoustic warmth.',
    logisticsChecklist: ['Ultra-subtle, emotive instrumental ragas (Bhairavi, Pahadi)', 'Zero abrupt sound cuts or harsh audio peaks', 'Pure acoustic warmth', 'Direct line-in to wedding videographer'],
    faqs: [
      { question: 'What ragas and melodies are played during the Vidaai ceremony in {City}?', answer: 'Maestros play timeless emotional farewell melodies including Raga Bhairavi, traditional Doli songs, and gentle acoustic Shehnai compositions.' },
      { question: 'Can the classical musicians coordinate timing with the wedding Pandit and family?', answer: 'Yes! Performers closely monitor the final rituals and begin the emotional musical accompaniment at the exact moment of the bride’s departure.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Shehnai & Instrumental Artists for Vidaai in {City} | Magnevents',
      metaDescriptionTemplate: 'Book soulful Shehnai, Sitar, and Santoor maestros for Vidaai and Doli ceremonies in {City} from {StartingPrice}. Pure emotional elegance and tradition.',
      h1Template: 'Vidaai & Doli Farewell Ceremony Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['pheras', 'varmala', 'wedding-reception', 'baraat']
  },
  {
    slug: 'wedding-after-party',
    name: 'Late Night Wedding After-Party & Silent Disco',
    shortName: 'Wedding After-Party',
    cluster: 'wedding',
    idealPerformers: ['Club DJ', 'Live Electronic Percussionist', 'Rapper / MC', 'Silent Disco Headphone System'],
    pricing: { minPrice: 22000, maxPrice: 140000, typicalDurationHours: 4, startingPriceLabel: '₹22,000' },
    soundCurfewInfo: 'Post-midnight party (11:00 PM – 4:00 AM) in soundproof club suites or via multi-channel wireless Silent Disco headphones to bypass sound curfews completely.',
    logisticsChecklist: ['Option for 100–300 wireless RF silent disco LED headphones with 3 DJ channels', 'Club-grade bass subwoofers for indoor soundproof rooms', 'Laser and strobe lighting package', 'Dual Pioneer CDJ consoles'],
    faqs: [
      { question: 'How do Silent Disco headphones solve outdoor wedding sound curfew issues in {City}?', answer: 'Silent Disco systems broadcast music over multi-channel RF wireless headphones. Guests dance to booming high-fidelity sound without making any external noise, completely bypassing 10 PM sound curfews.' },
      { question: 'Can we have multiple DJs playing simultaneously for the wedding after-party?', answer: 'Yes! Our Silent Disco systems allow up to 3 DJs playing Bollywood, Commercial EDM, and Punjabi/Hip-Hop at the same time, with LED headphones changing colors to match each DJ channel.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Wedding After-Party DJs & Silent Disco in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire top late-night wedding DJs, electronic percussionists, and Silent Disco systems in {City} from {StartingPrice}. Party until dawn with 100% arrival guarantee.',
      h1Template: 'Wedding After-Party DJs & Silent Disco in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['cocktail', 'bachelor-party', 'sangeet', 'wedding-pool-party']
  },
  {
    slug: 'destination-wedding',
    name: 'Destination & Royal Palace Wedding',
    shortName: 'Destination Wedding',
    cluster: 'wedding',
    idealPerformers: ['Multi-Genre Symphony Band', 'Celebrity Bollywood Singer', 'Royal Folk Troupe', 'Club DJ & Emcee'],
    pricing: { minPrice: 50000, maxPrice: 500000, typicalDurationHours: 5, startingPriceLabel: '₹50,000' },
    soundCurfewInfo: 'Palace courtyards, luxury beach resorts, and private heritage fort properties adhering to state tourism regulations.',
    logisticsChecklist: ['Complete end-to-end multi-day artist management across all wedding functions', 'Sound engineer and technical crew staying on-site throughout celebration', 'Full stage rider, trussing, line arrays, and digital consoles', 'Hospitality and artist green room coordination'],
    faqs: [
      { question: 'How does Magnevents handle multi-day destination wedding entertainment in {City}?', answer: 'We provide dedicated artist managers on-site who handle all travel, stage riders, soundchecks, and seamless transitions across Mehendi, Sangeet, Wedding, and After-Party functions.' },
      { question: 'Can we book famous celebrity Bollywood singers for a destination wedding in {City}?', answer: 'Yes! Magnevents facilitates direct celebrity bookings with complete rider compliance, technical production, and 0% agency markup.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Destination Wedding Live Bands & Artists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book luxury live bands, celebrity singers, and turnkey entertainment for destination weddings in {City} from {StartingPrice}. Full technical production with 100% arrival guarantee.',
      h1Template: 'Destination Wedding Live Bands & Artists in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'wedding-reception', 'cocktail', 'wedding-pool-party']
  },
  {
    slug: 'intimate-wedding',
    name: 'Intimate Lawn & Farmhouse Wedding',
    shortName: 'Intimate Wedding',
    cluster: 'wedding',
    idealPerformers: ['Acoustic Singer-Songwriter', 'Violin & Cello Duo', 'Flute & Sitar Duo', 'Jazz Trio'],
    pricing: { minPrice: 12000, maxPrice: 55000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Boutique lawns, villas, and private farmhouses; smooth controlled volume (below 50 dB) safe from neighbor disturbance.',
    logisticsChecklist: ['Compact column PA systems blending discreetly into luxury floral decor', 'Warm unplugged aesthetic with zero visible cable mess', 'Curated romantic acoustic setlists', 'Single 3-pin power outlet'],
    faqs: [
      { question: 'What style of live music is best for an intimate wedding of 50 to 100 guests in {City}?', answer: 'An unplugged acoustic singer-guitarist, solo violinist, or a flute-sitar duo creates an intimate, refined ambiance where guests can talk, dine, and enjoy live music without overwhelming volume.' },
      { question: 'Will the sound equipment look bulky or ruin our wedding decor aesthetics?', answer: 'Not at all! We use ultra-sleek, matte black or white column speakers that integrate seamlessly with your floral decor.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Intimate Wedding Acoustic Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book elegant acoustic singers, violinists, and intimate wedding duos in {City} from {StartingPrice}. Discreet premium sound, 0% agency commission.',
      h1Template: 'Intimate Wedding Live Music & Acoustic Singers in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['roka', 'welcome-dinner', 'pheras', 'varmala']
  },

  // =========================================================================
  // CLUSTER 2: ALL PRIVATE PARTIES & INTIMATE GATHERINGS
  // =========================================================================
  {
    slug: 'house-party',
    name: 'House Party & Living Room Concert',
    shortName: 'House Party',
    cluster: 'private-party',
    idealPerformers: ['Acoustic Singer', 'Guitarist-Vocalist', 'Compact DJ', 'Solo Musician'],
    pricing: {
      minPrice: 5999,
      maxPrice: 28000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹5,999'
    },
    soundCurfewInfo: 'Apartment and residential society rules typically mandate keeping music under 45-50 dB after 10 PM. Acoustic performers with compact column PAs are apartment-friendly.',
    logisticsChecklist: [
      'Compact column PA system (like Bose L1 or JBL EON) with zero floor clutter',
      'Single standard home 3-pin 5A power plug point',
      'Comfortable stool/chair for the guitarist/singer',
      'Direct interaction with guests in living room format'
    ],
    faqs: [
      {
        question: 'Will the live music be too loud for an apartment flat in {City}?',
        answer: 'Not at all! Our acoustic singers specialize in intimate, controlled-volume unplugged gigs that won’t disturb your society neighbors.'
      },
      {
        question: 'Can guests request their favorite retro and Bollywood songs live?',
        answer: 'Yes! Living room gigs are highly interactive where guests can request their favorite tracks on the fly.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Acoustic Singers for House Party in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire verified acoustic singers, guitarists, and DJs for your house party in {City} starting from {StartingPrice}. 0% agency fees, 100% arrival guarantee.',
      h1Template: 'Acoustic Singers & Musicians for House Party in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['terrace-party', 'farmhouse-party', '1st-birthday', 'wedding-anniversary']
  },
  {
    slug: 'terrace-party',
    name: 'Terrace & Rooftop Party',
    shortName: 'Terrace Party',
    cluster: 'private-party',
    idealPerformers: ['Acoustic Duo', 'Indie Singer', 'DJ', 'Percussionist'],
    pricing: {
      minPrice: 7999,
      maxPrice: 35000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹7,999'
    },
    soundCurfewInfo: 'Rooftops carry sound further into the open air. Position speakers facing inwards away from neighboring buildings and switch to acoustic unplugged jams after 10:00 PM.',
    logisticsChecklist: [
      'Weather-resistant canopy / covered station in case of sudden breeze or drizzle',
      'Heavy-duty extension cords with surge protection',
      'Stable microphone stands weighted against roof gusts',
      'Warm string/fairy lighting support'
    ],
    faqs: [
      {
        question: 'What is the best musical format for a rooftop gathering in {City}?',
        answer: 'An acoustic guitar + cajon duo or an indie singer-songwriter performing Bollywood unplugged, pop hits, and classic retro tunes is the top choice for terrace gatherings.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Rooftop & Terrace Party Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book top terrace party singers and acoustic duos in {City} from {StartingPrice}. Direct artist booking with instant quotes and guaranteed arrival.',
      h1Template: 'Terrace & Rooftop Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', 'farmhouse-party', 'pool-party']
  },
  {
    slug: 'farmhouse-party',
    name: 'Farmhouse & Villa Weekend Party',
    shortName: 'Farmhouse Party',
    cluster: 'private-party',
    idealPerformers: ['Full Live Band', 'Bollywood DJ', 'Live Dhol', 'Anchor'],
    pricing: {
      minPrice: 15000,
      maxPrice: 95000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Farmhouse properties offer greater acoustic isolation, but outdoor sound should still respect local rural/suburban police regulations.',
    logisticsChecklist: [
      'Reliable generator backup (15kVA+) to prevent voltage drops on rural farmhouse lines',
      'Raised wooden platform or paved lawn stage area',
      'Complete PA sound system with dual subwoofers and foldback monitors',
      'Adequate green room / resting room for performers during breaks'
    ],
    faqs: [
      {
        question: 'Do artists travel to out-of-city farmhouses around {City}?',
        answer: 'Yes! Our artists frequently travel to private farmhouses, resorts, and villas with all technical sound equipment included.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Bands & DJs for Farmhouse Party in {City} | Magnevents',
      metaDescriptionTemplate: 'Book dynamic live bands, party DJs, and singers for farmhouse celebrations in {City} starting at {StartingPrice}. Direct artist pricing.',
      h1Template: 'Farmhouse & Villa Live Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['pool-party', 'terrace-party', 'cocktail']
  },
  {
    slug: 'pool-party',
    name: 'Pool Party & Summer Sundowner',
    shortName: 'Pool Party',
    cluster: 'private-party',
    idealPerformers: ['EDM / Commercial DJ', 'Live Saxophonist', 'Percussionist / Dhol', 'Anchor'],
    pricing: {
      minPrice: 14000,
      maxPrice: 85000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹14,000'
    },
    soundCurfewInfo: 'Daytime pool events (2 PM – 7 PM) allow upbeat summer vibes. Keep electronics at a strict 15-foot safety perimeter from water edges.',
    logisticsChecklist: [
      'Elevated dry deck for DJ console and electrical cables at minimum 15 feet from water',
      'Waterproof cable protectors and RCD circuit breakers for complete guest safety',
      'High-energy wireless microphone for party host/games',
      'Shaded canopy over sound equipment to prevent thermal shutdown'
    ],
    faqs: [
      {
        question: 'Can the DJ play music by the poolside without danger of electrical issues?',
        answer: 'Yes. Our experienced technical teams utilize RCD safety breakers, waterproof cable ramps, and elevated platforms to ensure 100% electrical safety.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Pool Party DJs & Live Musicians in {City} | Magnevents',
      metaDescriptionTemplate: 'Book energetic pool party DJs, live saxophonists, and percussionists in {City} from {StartingPrice}. Direct booking, verified artists.',
      h1Template: 'Pool Party DJs & Live Music in {City}'
    },
    activeMonths: [3, 4, 5, 6, 7, 8, 9],
    relatedOccasions: ['farmhouse-party', 'bachelor-party', 'sundowner']
  },
  {
    slug: '1st-birthday',
    name: '1st Birthday Celebration & Kids Bash',
    shortName: '1st Birthday',
    cluster: 'private-party',
    idealPerformers: ['Kids Anchor / Host', 'Magician', 'Puppet Show Artist', 'Acoustic Singer'],
    pricing: {
      minPrice: 6500,
      maxPrice: 30000,
      typicalDurationHours: 2.5,
      startingPriceLabel: '₹6,500'
    },
    soundCurfewInfo: 'Keep speaker sound volume soft and gentle (under 65 dB) to ensure infants and toddlers are comfortable without acoustic shock.',
    logisticsChecklist: [
      'Child-safe wireless microphone for the anchor',
      'Open carpeted area for kids interactive games and magic tricks',
      'Soft nursery rhyme & upbeat Bollywood background music track curation',
      'Prizes and game props coordinated with the host'
    ],
    faqs: [
      {
        question: 'What kind of entertainers are recommended for a 1st birthday party?',
        answer: 'An interactive kids game anchor combined with an illusion magician or puppet artist keeps both children and parents engaged throughout the party.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Magicians & Kids Anchors for 1st Birthday in {City} | Magnevents',
      metaDescriptionTemplate: 'Book fun kids birthday anchors, magicians, and singers for 1st birthday parties in {City} starting from {StartingPrice}. Instant confirmation.',
      h1Template: '1st Birthday Party Anchors & Magicians in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', 'family-reunion']
  },
  {
    slug: '50th-birthday',
    name: '50th Golden Jubilee Birthday Celebration',
    shortName: '50th Birthday',
    cluster: 'private-party',
    idealPerformers: ['Retro Bollywood Singer', 'Ghazal Artist', 'Acoustic Band', 'Violinist', 'Anchor'],
    pricing: {
      minPrice: 10000,
      maxPrice: 65000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹10,000'
    },
    soundCurfewInfo: 'Banquet and home audio should maintain pleasant conversational acoustics with clear vocal projection and warm mid-tones.',
    logisticsChecklist: [
      'Curated setlist featuring golden era legends (Kishore Kumar, Mohammad Rafi, Lata Mangeshkar, RD Burman)',
      'High-fidelity vocal microphone (Shure Beta 58A or equivalent)',
      'Comfortable seating arrangement with direct line of sight to performer',
      'Opportunity for birthday celebrant and friends to sing alongside the artist'
    ],
    faqs: [
      {
        question: 'Can the singer perform specific Kishore Kumar and RD Burman songs requested by our parents?',
        answer: 'Yes! Our retro Bollywood vocalists are masters of 70s, 80s, and 90s classics and welcome custom song requests for milestone celebrations.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Retro Bollywood Singers for 50th Birthday in {City} | Magnevents',
      metaDescriptionTemplate: 'Book soulful retro Bollywood singers and ghazal artists for 50th birthday parties in {City} from {StartingPrice}. 0% agency fees, 100% arrival guarantee.',
      h1Template: 'Retro Bollywood Singers for 50th Birthday in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['wedding-anniversary', 'house-party', 'family-reunion']
  },
  {
    slug: 'wedding-anniversary',
    name: 'Wedding Anniversary Celebration',
    shortName: 'Anniversary',
    cluster: 'private-party',
    idealPerformers: ['Romantic Bollywood Singer', 'Acoustic Duo', 'Saxophonist', 'Violinist'],
    pricing: {
      minPrice: 8500,
      maxPrice: 50000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹8,500'
    },
    soundCurfewInfo: 'Standard 10 PM indoor sound rules apply. Soft romantic acoustics fit seamlessly into restaurant private dining rooms and home lawns.',
    logisticsChecklist: [
      'Romantic couple entry song pre-arranged with the musician',
      'Subtle ambient sound setup with zero intrusive cabling',
      'Wireless microphone for toast and speech moments',
      'Song dedication segment during dinner service'
    ],
    faqs: [
      {
        question: 'Can the singer perform our wedding song during the cake-cutting ceremony?',
        answer: 'Absolutely! Our artists will coordinate with you in advance to perform your special anthem live for the cake-cutting and couple dance.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Singers for Wedding Anniversary in {City} | Magnevents',
      metaDescriptionTemplate: 'Hire romantic Bollywood singers, acoustic guitarists, and violinists for wedding anniversaries in {City} from {StartingPrice}. Direct artist booking.',
      h1Template: 'Romantic Live Singers for Wedding Anniversary in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['50th-birthday', 'house-party', 'terrace-party']
  },
  {
    slug: 'baby-shower',
    name: 'Baby Shower & Godh Bharai',
    shortName: 'Baby Shower',
    cluster: 'private-party',
    idealPerformers: ['Folk Singer', 'Acoustic Vocalist', 'Emcee / Host', 'Flutist'],
    pricing: {
      minPrice: 7500,
      maxPrice: 35000,
      typicalDurationHours: 2.5,
      startingPriceLabel: '₹7,500'
    },
    soundCurfewInfo: 'Gentle, soothing sound levels under 60 dB are ideal to ensure the mother-to-be is relaxed throughout the celebration.',
    logisticsChecklist: [
      'Gentle acoustic background setup',
      'Games emcee for family guessing games and baby trivia',
      'Dedicated microphone for elder blessings and songs',
      'Punctual arrival 45 minutes before ceremony start'
    ],
    faqs: [
      {
        question: 'Do you offer performers who sing traditional Godh Bharai folk songs in {City}?',
        answer: 'Yes! We have vocalists specializing in traditional regional Godh Bharai songs, suhar geet, and celebratory family melodies.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Baby Shower & Godh Bharai Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book traditional and acoustic singers for Baby Shower & Godh Bharai ceremonies in {City} starting from {StartingPrice}. Instant verified booking.',
      h1Template: 'Baby Shower & Godh Bharai Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', 'family-reunion', 'mehendi']
  },
  {
    slug: 'kitty-party',
    name: 'Kitty Party & Ladies Afternoon',
    shortName: 'Kitty Party',
    cluster: 'private-party',
    idealPerformers: ['Female Vocalist', 'Acoustic Guitarist', 'Standup Comedian', 'Party Anchor'],
    pricing: {
      minPrice: 5000,
      maxPrice: 22000,
      typicalDurationHours: 2.5,
      startingPriceLabel: '₹5,000'
    },
    soundCurfewInfo: 'Daytime restaurant private dining rooms and club halls (12 PM – 4 PM). Compact sound systems ensure easy conversation while enjoying live melodies.',
    logisticsChecklist: [
      'Compact plug-and-play portable amplifier',
      'Fun interactive game hosting gear',
      'Curated mix of 90s Bollywood, Punjabi hits, and retro melodies',
      'Hassle-free setup completed in 20 minutes'
    ],
    faqs: [
      {
        question: 'Can the singer host musical games like Antakshari and Tambola?',
        answer: 'Yes! Our performers are seasoned entertainers who lead interactive Antakshari rounds and tambola musical cues during the kitty party.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Kitty Party Singers & Anchors in {City} | Magnevents',
      metaDescriptionTemplate: 'Book lively singers, acoustic guitarists, and game anchors for kitty parties in {City} from {StartingPrice}. 0% middleman fees, instant direct quotes.',
      h1Template: 'Kitty Party Singers & Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', 'mehendi']
  },
  {
    slug: 'family-reunion',
    name: 'Family Reunion & Get-Together',
    shortName: 'Family Reunion',
    cluster: 'private-party',
    idealPerformers: ['Multi-Genre Singer', 'Acoustic Band', 'Karaoke Jockey (KJ)', 'Dhol'],
    pricing: {
      minPrice: 8000,
      maxPrice: 40000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹8,000'
    },
    soundCurfewInfo: 'Indoor and backyard sound systems calibrated for all generations from grandparents to toddlers.',
    logisticsChecklist: [
      'Dual wireless microphones for multi-generational karaoke participation',
      'Wide repertoire spanning 1960s golden oldies to 2026 trending hits',
      'Comfortable staging area with minimal equipment footprint',
      'Backup battery power for outdoor lawn garden spots'
    ],
    faqs: [
      {
        question: 'Can the artist bring a karaoke setup for family members to sing along?',
        answer: 'Yes! We offer live singer + karaoke packages equipped with guest mics and lyric screens for high-energy family singing.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Singers for Family Reunion in {City} | Magnevents',
      metaDescriptionTemplate: 'Book versatile live singers and karaoke hosts for family reunions in {City} from {StartingPrice}. Verified performers with 100% arrival guarantee.',
      h1Template: 'Live Singers & Entertainment for Family Reunions in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', '50th-birthday', 'wedding-anniversary']
  },

  // =========================================================================
  // CLUSTER 3: YEAR-END & NEW YEAR SURGE (PEAK Q4 COMMERCIAL OPPORTUNITY)
  // =========================================================================
  {
    slug: 'christmas-party',
    name: 'Christmas Eve & Day Live Celebration',
    shortName: 'Christmas Party',
    cluster: 'year-end',
    idealPerformers: ['Jazz & Carol Band', 'Acoustic Singer', 'Western Vocalist', 'Saxophonist', 'DJ'],
    pricing: {
      minPrice: 15000,
      maxPrice: 120000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Christmas Eve dinner services in cafes and restaurants adhere to midnight festive extensions where granted by local administration.',
    logisticsChecklist: [
      'Curated holiday setlist featuring festive carols, jazz standards, and upbeat winter pop',
      'Acoustic piano/keyboard with warm amplification',
      'Festive red/gold stage accents and warm lighting',
      'Early sound check prior to busy Christmas dinner seatings'
    ],
    faqs: [
      {
        question: 'Do you provide live jazz bands or carol vocalists for Christmas dinners in {City}?',
        answer: 'Yes! We offer solo jazz saxophonists, acoustic duos, and 4-piece holiday bands performing classic Christmas carols and western classics.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Christmas Party Live Bands & Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book live jazz bands, carol singers, and acoustic performers for Christmas Eve & Day in {City} from {StartingPrice}. Direct artist booking.',
      h1Template: 'Christmas Eve & Day Live Entertainment in {City}'
    },
    activeMonths: [11, 12],
    peakWindow: { startMonth: 12, startDay: 15, endMonth: 12, endDay: 26 },
    relatedOccasions: ['nye-party', 'new-year-brunch', 'cocktail']
  },
  {
    slug: 'nye-party',
    name: "New Year's Eve 31st Dec Countdown Bash",
    shortName: 'NYE Party',
    cluster: 'year-end',
    idealPerformers: ['Headline Bollywood DJ', 'Rock Live Band', 'Celebrity Singer', 'High-Energy Anchor', 'Live Dhol'],
    pricing: {
      minPrice: 35000,
      maxPrice: 400000,
      typicalDurationHours: 5,
      startingPriceLabel: '₹35,000'
    },
    soundCurfewInfo: 'Special municipal / police NYE sound extension permissions usually permit music until 12:30 AM or 1:00 AM. Confirm local city circular for 31st Dec.',
    logisticsChecklist: [
      'High-power concert line array audio with dual 21-inch subwoofers',
      'Midnight countdown synchronizer connected to stage screens and confetti drops',
      'Artist security escort and dedicated backstage green room access',
      'Dual redundant laptops and Pioneer DJ decks for uninterrupted performance'
    ],
    faqs: [
      {
        question: 'How early should we book a DJ or live band for New Year’s Eve in {City}?',
        answer: 'NYE artists are booked 3 to 6 weeks in advance due to massive surge demand across clubs, hotels, and private farmhouse bashes.'
      },
      {
        question: 'Does the artist perform right through the midnight countdown moment?',
        answer: 'Yes! The artist builds up high-octane tempo towards 11:59 PM, orchestrating the live crowd countdown to 12:00 AM.'
      }
    ],
    seoTemplates: {
      titleTemplate: "Book New Year's Eve 31 Dec DJs & Live Bands in {City} | Magnevents",
      metaDescriptionTemplate: "Book top DJs, live bands, and performers for New Year's Eve 31st Dec in {City} from {StartingPrice}. Secure verified artists with 100% arrival guarantee.",
      h1Template: "New Year's Eve 31st Dec Countdown DJs & Live Bands in {City}"
    },
    activeMonths: [10, 11, 12],
    peakWindow: { startMonth: 11, startDay: 1, endMonth: 12, endDay: 31 },
    relatedOccasions: ['christmas-party', 'new-year-brunch', 'cocktail']
  },
  {
    slug: 'new-year-brunch',
    name: 'New Year’s Day 1st Jan Live Music & Brunch',
    shortName: 'New Year Brunch',
    cluster: 'year-end',
    idealPerformers: ['Acoustic Trio', 'Flutist', 'Saxophonist', 'Indie Pop Singer', 'Lounge DJ'],
    pricing: {
      minPrice: 12000,
      maxPrice: 65000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹12,000'
    },
    soundCurfewInfo: 'Daytime sunshine acoustic music (12:00 PM – 4:00 PM) calibrated for relaxing outdoor lawns and cafe brunches.',
    logisticsChecklist: [
      'Pleasant outdoor acoustic coverage with distributed satellite speakers',
      'Shaded performance zone protected from direct afternoon glare',
      'Curated chill-out lounge, acoustic pop, and retro Bollywood setlists',
      'Seamless transition from calm morning tunes to upbeat afternoon beats'
    ],
    faqs: [
      {
        question: 'What is the ideal vibe for a 1st Jan New Year brunch?',
        answer: 'Smooth acoustic guitar, sax melodies, and soothing vocal covers of popular English and Hindi hits create a refreshing, joyful start to the new year.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book New Year Day 1 Jan Brunch Singers & Musicians in {City} | Magnevents',
      metaDescriptionTemplate: 'Book relaxing acoustic duos, saxophonists, and singers for 1st Jan New Year brunch in {City} from {StartingPrice}. Direct artist booking with zero markup.',
      h1Template: 'New Year Day 1st Jan Brunch Live Music in {City}'
    },
    activeMonths: [11, 12, 1],
    peakWindow: { startMonth: 12, startDay: 20, endMonth: 1, endDay: 2 },
    relatedOccasions: ['nye-party', 'christmas-party']
  },

  // =========================================================================
  // CLUSTER 4: FULL 12-MONTH INDIAN FESTIVAL CALENDAR
  // =========================================================================
  {
    slug: 'lohri',
    name: 'Lohri Celebration & Bonfire Folk Night',
    shortName: 'Lohri',
    cluster: 'festival',
    idealPerformers: ['Punjabi Folk Singer', 'Live Dhol Squad', 'Giddha Troupe', 'DJ'],
    pricing: {
      minPrice: 14000,
      maxPrice: 75000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹14,000'
    },
    soundCurfewInfo: 'Bonfire gatherings require outdoor speakers directed away from sleeping quarters, observing 10 PM sound moderation.',
    logisticsChecklist: [
      'Safe perimeter between the ceremonial bonfire and artist sound equipment',
      'Live Punjabi dhol team for the traditional Lohri Parikrama',
      'Wireless microphones for family Sundar Mundariye boliyan',
      'High-energy Punjabi track list for post-ritual dance'
    ],
    faqs: [
      {
        question: 'Can we book a live Punjabi singer who sings traditional Lohri songs in {City}?',
        answer: 'Yes! Our Punjabi folk artists perform traditional Lohri folk songs like Sundar Mundariye, followed by high-energy Bhangra and modern Punjabi dance tracks.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Lohri Folk Singers & Live Dhol in {City} | Magnevents',
      metaDescriptionTemplate: 'Book authentic Punjabi folk singers and live dhol squads for Lohri celebrations in {City} from {StartingPrice}. Guaranteed artist arrival.',
      h1Template: 'Lohri Folk Singers & Live Dhol in {City}'
    },
    activeMonths: [12, 1],
    peakWindow: { startMonth: 12, startDay: 25, endMonth: 1, endDay: 14 },
    relatedOccasions: ['makar-sankranti', 'baisakhi']
  },
  {
    slug: 'makar-sankranti',
    name: 'Makar Sankranti & Kite Flying Festival',
    shortName: 'Makar Sankranti',
    cluster: 'festival',
    idealPerformers: ['Terrace DJ', 'Folk Singer', 'Live Dhol', 'Anchor'],
    pricing: {
      minPrice: 9000,
      maxPrice: 45000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹9,000'
    },
    soundCurfewInfo: 'Daytime rooftop sound systems (10 AM – 6 PM) celebrating kite competitions with high-energy patriotic and Gujarati/folk music.',
    logisticsChecklist: [
      'Rooftop DJ setup secured against kite string (manja) entanglement',
      'High-throw outdoor horn or PA speakers to carry music across terraces',
      'Upbeat mix of Gujarati Garba, Kai Po Che soundtracks, and Bollywood dance anthems',
      'Covered equipment table protected from direct sun'
    ],
    faqs: [
      {
        question: 'Can the DJ play high-energy Kai Po Che and Garba tracks on our terrace in {City}?',
        answer: 'Yes! Our Sankranti DJs specialize in rooftop kite-flying sets loaded with traditional folk beats, EDM Garba, and popular Bollywood celebration songs.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Makar Sankranti Terrace DJs & Folk Artists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book festive rooftop DJs and live musicians for Makar Sankranti & Uttarayan in {City} from {StartingPrice}. Instant direct quotes with zero fees.',
      h1Template: 'Makar Sankranti & Uttarayan Live Entertainment in {City}'
    },
    activeMonths: [12, 1],
    peakWindow: { startMonth: 1, startDay: 1, endMonth: 1, endDay: 15 },
    relatedOccasions: ['lohri', 'pongal', 'terrace-party']
  },
  {
    slug: 'valentines-day',
    name: 'Valentine’s Day Romantic Live Music',
    shortName: 'Valentine’s Day',
    cluster: 'festival',
    idealPerformers: ['Acoustic Romantic Singer', 'Violinist', 'Saxophonist', 'Acoustic Duo'],
    pricing: {
      minPrice: 10000,
      maxPrice: 50000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹10,000'
    },
    soundCurfewInfo: 'Intimate restaurant and lounge dining volume levels under 65 dB to maintain candle-light romantic ambiance.',
    logisticsChecklist: [
      'Heartfelt acoustic setlist (Ed Sheeran, Arijit Singh, Atif Aslam, Prateek Kuhad)',
      'Subtle lighting and compact acoustic gear footprint',
      'Table-to-table violin or saxophone serenades for couples',
      'Sound check completed before early 7 PM dinner arrivals'
    ],
    faqs: [
      {
        question: 'Can a violinist roam between dining tables to play romantic songs for couples?',
        answer: 'Yes! Roaming wireless acoustic violinists and saxophonists are our #1 requested Valentine’s format for restaurants and cafes in {City}.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Valentine’s Day Romantic Live Singers & Violinists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book romantic acoustic singers, violinists, and saxophonists for Valentine’s Day in {City} from {StartingPrice}. 100% Artist Arrival Guarantee.',
      h1Template: 'Valentine’s Day Romantic Live Music in {City}'
    },
    activeMonths: [1, 2],
    peakWindow: { startMonth: 2, startDay: 1, endMonth: 2, endDay: 15 },
    relatedOccasions: ['wedding-anniversary', 'cocktail']
  },
  {
    slug: 'holi-party',
    name: 'Holi Party & Dhuleti Rain Dance Bash',
    shortName: 'Holi Party',
    cluster: 'festival',
    idealPerformers: ['High-Energy Bollywood DJ', 'Live Dhol Squad', 'Percussionist', 'Celebrity Singer', 'Anchor'],
    pricing: {
      minPrice: 20000,
      maxPrice: 160000,
      typicalDurationHours: 4.5,
      startingPriceLabel: '₹20,000'
    },
    soundCurfewInfo: 'Daytime celebrations (9 AM – 3 PM). High-decibel outdoor sound permitted per daytime limits with standard municipal permissions.',
    logisticsChecklist: [
      'Strict waterproof elevated stage setup protected from water cannons and gulal spray',
      'High-impact outdoor line array with deep subwoofers for rain dance arena',
      'Multiple live Punjabi and organic dhol players for non-stop energy',
      'Non-stop 4-hour high-tempo Bollywood & EDM Holi playlist'
    ],
    faqs: [
      {
        question: 'Are the sound equipment and DJ protected from organic gulal and water?',
        answer: 'Yes. Our production crews use transparent acrylic shields, elevated platforms, and waterproof heavy-duty covers ensuring 100% equipment and artist safety.'
      },
      {
        question: 'Can we book a live dhol team alongside the Holi DJ in {City}?',
        answer: 'Yes! The DJ + Live Dhol Jugalbandi is the biggest attraction for Holi rain dances and farmhouse parties across {City}.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Holi Party DJs & Live Dhol Squads in {City} | Magnevents',
      metaDescriptionTemplate: 'Book top-rated Holi party DJs, live dhol squads, and singers in {City} from {StartingPrice}. High-energy rain dance entertainment with guaranteed arrival.',
      h1Template: 'Holi Party DJs & Live Dhol in {City}'
    },
    activeMonths: [2, 3],
    peakWindow: { startMonth: 2, startDay: 20, endMonth: 3, endDay: 28 },
    relatedOccasions: ['pool-party', 'farmhouse-party', 'baisakhi']
  },
  {
    slug: 'baisakhi',
    name: 'Baisakhi Cultural Festival & Folk Celebration',
    shortName: 'Baisakhi',
    cluster: 'festival',
    idealPerformers: ['Punjabi Folk Singer', 'Bhangra Troupe', 'Live Dhol Squad', 'Giddha Performers'],
    pricing: {
      minPrice: 15000,
      maxPrice: 80000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Traditional harvest festival celebration observed in club lawns, hotels, and community centers.',
    logisticsChecklist: [
      'Wooden stage for live Bhangra group footwork',
      'Acoustic microphones for dholak, chimta, algozey, and tumbi',
      'Authentic Punjabi ceremonial costumes',
      'Family boliyan segment coordinated with the anchor'
    ],
    faqs: [
      {
        question: 'Can we book a traditional Bhangra and Giddha troupe along with live singers?',
        answer: 'Yes! We provide full cultural ensembles featuring synchronized Bhangra dancers, dhol teams, and traditional Punjabi folk vocalists.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Baisakhi Punjabi Folk Singers & Bhangra Troupes in {City} | Magnevents',
      metaDescriptionTemplate: 'Book authentic Punjabi singers, live dhol players, and Bhangra dance troupes for Baisakhi in {City} from {StartingPrice}. 0% middleman fees.',
      h1Template: 'Baisakhi Folk Singers & Bhangra Artists in {City}'
    },
    activeMonths: [3, 4],
    peakWindow: { startMonth: 3, startDay: 25, endMonth: 4, endDay: 15 },
    relatedOccasions: ['lohri', 'holi-party']
  },
  {
    slug: 'janmashtami',
    name: 'Janmashtami Bhajan & Dahi Handi Celebration',
    shortName: 'Janmashtami',
    cluster: 'festival',
    idealPerformers: ['Bhajan Singer', 'Flutist', 'Live Dhol / Nashik Dhol', 'Devotional Troupe'],
    pricing: {
      minPrice: 12000,
      maxPrice: 65000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹12,000'
    },
    soundCurfewInfo: 'Midnight Krishna Janmotsav prayers at temples and societies must use directional indoor speakers after 10 PM.',
    logisticsChecklist: [
      'Traditional floor baithak setup with velvet carpet and flower decor',
      'Harmonium, tabla, flute, and octapad audio inputs',
      'Live Krishna bhajan and aarti repertoire',
      'High-impact live dhol team for afternoon Dahi Handi competitions'
    ],
    faqs: [
      {
        question: 'Can the bhajan group sing until midnight for Krishna Janmotsav in {City}?',
        answer: 'Yes! Our devotional artists regularly perform special midnight vigil sets (until 12:30 AM) with sweet Krishna aartis and soul-stirring bhajans.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Janmashtami Bhajan Singers & Flutists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book Krishna bhajan singers, classical flutists, and live dhol squads for Janmashtami in {City} starting from {StartingPrice}. Verified direct rates.',
      h1Template: 'Janmashtami Bhajan Singers & Live Music in {City}'
    },
    activeMonths: [7, 8],
    peakWindow: { startMonth: 8, startDay: 10, endMonth: 8, endDay: 30 },
    relatedOccasions: ['ganesh-chaturthi', 'navratri-garba']
  },
  {
    slug: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi & Visarjan Live Dhol',
    shortName: 'Ganesh Chaturthi',
    cluster: 'festival',
    idealPerformers: ['Nashik Dhol Tasha Pathak', 'Bhajan Singer', 'Devotional Band', 'Sound Truck'],
    pricing: {
      minPrice: 16000,
      maxPrice: 95000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹16,000'
    },
    soundCurfewInfo: 'Aagaman and Visarjan processions must follow local police procession routes and designated decibel curfews.',
    logisticsChecklist: [
      'Synchronized Dhol-Tasha troop (8 to 25 instruments)',
      'Traditional Maharashtrian attire with saffron phetas',
      'High-decibel acoustic resonance for street procession',
      'Sound vehicle integration with wireless microphone for aarti'
    ],
    faqs: [
      {
        question: 'Can we book an authentic Nashik Dhol Tasha Pathak for Ganpati Visarjan in {City}?',
        answer: 'Yes! We feature vetted, thunderous Dhol Tasha squads that bring electrifying energy to Ganesh Aagaman and Visarjan processions.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Ganesh Chaturthi Dhol Tasha & Bhajan Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book thunderous Nashik Dhol Tasha Pathaks and devotional bhajan singers for Ganesh Chaturthi in {City} from {StartingPrice}. Instant verified booking.',
      h1Template: 'Ganesh Chaturthi Dhol Tasha & Live Music in {City}'
    },
    activeMonths: [8, 9],
    peakWindow: { startMonth: 8, startDay: 20, endMonth: 9, endDay: 20 },
    relatedOccasions: ['navratri-garba', 'janmashtami', 'durga-puja']
  },
  {
    slug: 'navratri-garba',
    name: 'Navratri Dandiya Raas & Garba Night',
    shortName: 'Navratri Garba',
    cluster: 'festival',
    idealPerformers: ['Authentic Gujarati Garba Singer', 'Live Orchestra', 'Folk Dhol / Dholak', 'Dandiya DJ'],
    pricing: {
      minPrice: 25000,
      maxPrice: 250000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹25,000'
    },
    soundCurfewInfo: 'Outdoor Garba grounds in various states receive designated curfew relaxations until midnight during the 9 nights of Navratri.',
    logisticsChecklist: [
      'Grand orchestra stage with multiple vocalists, octapad, acoustic dhol, keyboard, and rhythm section',
      'Powerful 360-degree ground sound distribution for circular dancing crowds',
      'Dynamic Gujarati folk and modern Bollywood Garba mashup arrangements',
      'Vocal in-ear monitors for lead Garba singers'
    ],
    faqs: [
      {
        question: 'Do your Garba singers perform both traditional Gujarati Chogada/Sanedo and Bollywood tracks?',
        answer: 'Yes! Our authentic Garba troupes perform seamless transitions from traditional Dakla, Dodhiya, and 3-Taali rhythms to trending Bollywood Dandiya hits.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Navratri Garba Singers & Dandiya Live Bands in {City} | Magnevents',
      metaDescriptionTemplate: 'Book authentic Gujarati Garba singers, Dandiya live bands, and folk dhol artists in {City} from {StartingPrice}. 0% agency fees, 100% arrival guarantee.',
      h1Template: 'Navratri Dandiya Raas & Garba Live Bands in {City}'
    },
    activeMonths: [9, 10],
    peakWindow: { startMonth: 9, startDay: 15, endMonth: 10, endDay: 25 },
    relatedOccasions: ['durga-puja', 'diwali-taash', 'ganesh-chaturthi']
  },
  {
    slug: 'durga-puja',
    name: 'Durga Puja Cultural Evenings & Dhak',
    shortName: 'Durga Puja',
    cluster: 'festival',
    idealPerformers: ['Traditional Dhak Players', 'Bengali & Bollywood Singer', 'Folk Troupe', 'Rabindra Sangeet Vocalist'],
    pricing: {
      minPrice: 15000,
      maxPrice: 120000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Pandal cultural stages follow local municipal guidelines, typically concluding open-air amplification by 10:00 PM.',
    logisticsChecklist: [
      'Live traditional Bengali Dhak ensemble for ceremonial Dhunuchi dance',
      'High-grade microphones for acoustic instruments (harmonium, sitar, flute, tabla)',
      'Dual master vocal monitors for headline musical stage nights',
      'Punctual technical check completed before evening Sandhya Aarti'
    ],
    faqs: [
      {
        question: 'Can we book traditional Dhakis (Dhak players) for our Durga Puja pandal in {City}?',
        answer: 'Yes! We provide master Dhak troupes who perform energetic ceremonial rhythms for Bodhon, Sandhi Puja, Dhunuchi Naach, and Sindoor Khela.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Durga Puja Dhak Players & Cultural Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book traditional Dhak players, Bengali vocalists, and Bollywood singers for Durga Puja in {City} from {StartingPrice}. Direct transparent rates.',
      h1Template: 'Durga Puja Dhak Players & Cultural Artists in {City}'
    },
    activeMonths: [9, 10],
    peakWindow: { startMonth: 9, startDay: 25, endMonth: 10, endDay: 25 },
    relatedOccasions: ['navratri-garba', 'diwali-taash']
  },
  {
    slug: 'karwa-chauth',
    name: 'Karwa Chauth Sangeet & Moonrise Musical Night',
    shortName: 'Karwa Chauth',
    cluster: 'festival',
    idealPerformers: ['Romantic Bollywood Singer', 'Acoustic Guitarist', 'Violinist', 'Flutist'],
    pricing: {
      minPrice: 8000,
      maxPrice: 40000,
      typicalDurationHours: 2.5,
      startingPriceLabel: '₹8,000'
    },
    soundCurfewInfo: 'Terrace and society gatherings timed around evening moonrise (7:30 PM – 10:00 PM), comfortably finishing before curfew.',
    logisticsChecklist: [
      'Curated romantic Bollywood repertoire celebrating marital devotion and love',
      'Warm acoustic speaker setup for terrace or garden society gatherings',
      'Wireless mic for thali puja rituals and festive announcements',
      'Special song cue for the moon sighting moment'
    ],
    faqs: [
      {
        question: 'Can the singer perform live during the Karwa Chauth moon sighting and puja?',
        answer: 'Yes! Our artists specialize in romantic, devotional melodies that accompany the evening thali rituals and moon-sighting dinner celebration.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Karwa Chauth Sangeet Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book soulful live singers, acoustic duos, and violinists for Karwa Chauth evenings in {City} from {StartingPrice}. Instant verified booking.',
      h1Template: 'Karwa Chauth Sangeet & Live Music in {City}'
    },
    activeMonths: [10, 11],
    peakWindow: { startMonth: 10, startDay: 15, endMonth: 11, endDay: 5 },
    relatedOccasions: ['diwali-taash', 'wedding-anniversary']
  },
  {
    slug: 'diwali-taash',
    name: 'Diwali Party & Taash Night Entertainment',
    shortName: 'Diwali Taash Party',
    cluster: 'festival',
    idealPerformers: ['Lounge DJ', 'Acoustic Bollywood Singer', 'Saxophonist', 'Sufi Duo'],
    pricing: {
      minPrice: 12000,
      maxPrice: 75000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹12,000'
    },
    soundCurfewInfo: 'Diwali private farmhouse and terrace parties must moderate outdoor sound by 10 PM or shift into living room card-table areas.',
    logisticsChecklist: [
      'Ambient lounge sound setup that doesn’t overpower card table conversations',
      'Deep house Bollywood acoustic remixes and retro mashups',
      'Compact wireless setup easily moved indoors if outdoor temperatures dip',
      'Warm lighting coordination with festive diya decor'
    ],
    faqs: [
      {
        question: 'How do performers adapt music for a Diwali card / taash party?',
        answer: 'Our artists provide balanced ambient music—starting with soulful acoustic covers during drinks, keeping volume conversational around card tables, and ramping up energy later for celebratory dancing.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Diwali Party Singers & Lounge DJs in {City} | Magnevents',
      metaDescriptionTemplate: 'Book elegant live singers, saxophonists, and lounge DJs for Diwali Taash parties in {City} from {StartingPrice}. Direct artist booking with 0% markup.',
      h1Template: 'Diwali Party & Taash Night Live Entertainment in {City}'
    },
    activeMonths: [10, 11],
    peakWindow: { startMonth: 10, startDay: 20, endMonth: 11, endDay: 15 },
    relatedOccasions: ['house-party', 'terrace-party', 'christmas-party']
  },

  // =========================================================================
  // CLUSTER 5: CORPORATE, CAMPUS & COMMERCIAL EVENTS
  // =========================================================================
  {
    slug: 'corporate-annual-day',
    name: 'Corporate Annual Day & Awards Night',
    shortName: 'Corporate Annual Day',
    cluster: 'corporate',
    idealPerformers: ['Corporate Emcee / Anchor', 'Headline Live Band', 'Celebrity Standup Comedian', 'DJ'],
    pricing: {
      minPrice: 25000,
      maxPrice: 350000,
      typicalDurationHours: 4.5,
      startingPriceLabel: '₹25,000'
    },
    soundCurfewInfo: 'Hotel convention centers and auditorium events run until 11 PM or midnight per hotel banquet license.',
    logisticsChecklist: [
      'Flawless wireless podium and lapel microphone systems for executive speeches',
      'Dedicated AV sound engineer and audio console for seamless awards audio stings',
      'Full stage production with high-output line arrays and intelligent lighting',
      'Strict adherence to company brand guidelines and dress code'
    ],
    faqs: [
      {
        question: 'Can you provide GST-compliant invoices for corporate artist bookings in {City}?',
        answer: 'Yes! Magnevents provides 100% compliant GST invoicing, corporate vendor onboarding, and formal contracts for enterprise clients.'
      },
      {
        question: 'Can the emcee conduct engaging team-building games between awards?',
        answer: 'Our corporate emcees specialize in high-energy corporate engagement, trivia, leadership banter, and seamless stage timing.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Corporate Annual Day Bands & Anchors in {City} | Magnevents',
      metaDescriptionTemplate: 'Book professional corporate anchors, live bands, and comedians for corporate annual days in {City} from {StartingPrice}. GST invoice and verified performers.',
      h1Template: 'Corporate Annual Day Live Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['corporate-gala-dinner', 'product-launch']
  },
  {
    slug: 'corporate-gala-dinner',
    name: 'Corporate Gala Dinner & Executive Networking',
    shortName: 'Gala Dinner',
    cluster: 'corporate',
    idealPerformers: ['Jazz Ensemble', 'Acoustic Symphony Trio', 'Saxophonist', 'Lounge Vocalist'],
    pricing: {
      minPrice: 20000,
      maxPrice: 180000,
      typicalDurationHours: 3.5,
      startingPriceLabel: '₹20,000'
    },
    soundCurfewInfo: 'Sound levels engineered for sophisticated networking and business discussion without ear fatigue.',
    logisticsChecklist: [
      'Discreet high-fidelity column PA system with uniform room dispersion',
      'Elegant black-tie / formal stage presence',
      'Instrumental covers of classic rock, pop anthems, and international jazz standards',
      'Audio feed for corporate videography and live streaming'
    ],
    faqs: [
      {
        question: 'What is the best musical act for an international corporate delegation dinner?',
        answer: 'An instrumental trio (Saxophone, Electric Violin, Keyboard) or an acoustic western vocalist performing timeless global classics provides the ideal prestige ambiance.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Corporate Gala Dinner Musicians & Saxophonists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book elite jazz bands, violinists, and saxophonists for corporate gala dinners in {City} from {StartingPrice}. Direct corporate booking with GST invoicing.',
      h1Template: 'Corporate Gala Dinner Live Music in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['corporate-annual-day', 'product-launch']
  },
  {
    slug: 'product-launch',
    name: 'Product Launch & Brand Activation',
    shortName: 'Product Launch',
    cluster: 'corporate',
    idealPerformers: ['Dynamic Anchor', 'Laser / LED Violinist', 'Percussion Troupe', 'DJ'],
    pricing: {
      minPrice: 22000,
      maxPrice: 200000,
      typicalDurationHours: 3,
      startingPriceLabel: '₹22,000'
    },
    soundCurfewInfo: 'Mall atriums, expo centers, and convention centers follow indoor commercial sound regulations.',
    logisticsChecklist: [
      'Synchronized reveal soundtrack cued with curtain drops or laser mapping',
      'Charismatic emcee briefed on brand USPs and key product messaging',
      'Wireless stage roaming gear for high customer/media interaction',
      'Technical rehearsal conducted 3 hours prior to media launch'
    ],
    faqs: [
      {
        question: 'Can the emcee memorize and present our technical product script?',
        answer: 'Yes! Our professional corporate anchors review client briefing decks and teleprompters in advance to deliver articulate brand presentations.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Product Launch Anchors & Performers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book charismatic anchors, live percussionists, and performers for product launches in {City} starting from {StartingPrice}. Verified direct rates.',
      h1Template: 'Product Launch Anchors & Entertainment in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['corporate-annual-day', 'corporate-gala-dinner']
  },
  {
    slug: 'college-fest',
    name: 'College Cultural Fest & Star Night',
    shortName: 'College Fest',
    cluster: 'corporate',
    idealPerformers: ['Rock / Fusion Live Band', 'Celebrity Singer', 'EDM DJ', 'Rapper / Hip-Hop Artist'],
    pricing: {
      minPrice: 35000,
      maxPrice: 500000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹35,000'
    },
    soundCurfewInfo: 'College campus outdoor grounds must follow strict 10 PM sound curfew or obtain explicit district magistrate / police sound permissions.',
    logisticsChecklist: [
      'Heavy-duty concert stage (minimum 24x20 ft) with barricaded perimeter and bouncers',
      'Massive concert line array sound system with dual 18-inch or 21-inch subwoofers',
      'Full artist rider compliance (stage monitors, drum kit, guitar amplifiers, wireless in-ears)',
      'Security liaison for crowd management during star night entry and exit'
    ],
    faqs: [
      {
        question: 'How do you handle technical artist riders for college cultural fests in {City}?',
        answer: 'Our production team liaises directly with the artist management and your college student council to ensure 100% rider compliance within budget.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book College Fest Live Bands & DJs in {City} | Magnevents',
      metaDescriptionTemplate: 'Book energetic live rock bands, celebrity singers, and EDM DJs for college cultural festivals in {City} from {StartingPrice}. 100% arrival guarantee.',
      h1Template: 'College Cultural Fest Live Bands & Artists in {City}'
    },
    activeMonths: [1, 2, 3, 9, 10, 11],
    relatedOccasions: ['corporate-annual-day', 'cocktail', 'nye-party']
  },
  {
    slug: 'sundowner',
    name: 'Sundowner & Sunset Lounge Music',
    shortName: 'Sundowner',
    cluster: 'corporate',
    idealPerformers: ['Lounge DJ', 'Saxophonist', 'Acoustic Guitarist', 'Percussionist'],
    pricing: {
      minPrice: 15000,
      maxPrice: 75000,
      typicalDurationHours: 4,
      startingPriceLabel: '₹15,000'
    },
    soundCurfewInfo: 'Outdoor sunset events (4:30 PM – 8:30 PM) providing optimal golden-hour musical experience without curfew friction.',
    logisticsChecklist: [
      'Tropical house, afrobeat, and organic downtempo playlist curation',
      'Warm sunlight-friendly visual staging',
      'Wireless saxophone and bongo integration with DJ mixer',
      'Subtle lighting transition from golden hour into evening ambiance'
    ],
    faqs: [
      {
        question: 'What music works best for a sunset sundowner in {City}?',
        answer: 'Deep melodic house, live saxophone solos over lounge beats, and acoustic pop covers create an unforgettable sunset atmosphere.'
      }
    ],
    seoTemplates: {
      titleTemplate: 'Book Sundowner DJs & Live Saxophonists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book chillout lounge DJs, live saxophonists, and percussionists for sundowner sessions in {City} from {StartingPrice}. Direct artist booking with 0% agency fees.',
      h1Template: 'Sundowner DJs & Live Musicians in {City}'
    },
    activeMonths: [10, 11, 12, 1, 2, 3, 4],
    relatedOccasions: ['pool-party', 'terrace-party', 'cocktail']
  }
];

// Helper maps & accessors
export const OCCASION_BY_SLUG: Record<string, MasterOccasion> = MASTER_OCCASIONS.reduce((acc, occ) => {
  acc[occ.slug] = occ;
  return acc;
}, {} as Record<string, MasterOccasion>);

export function getOccasionBySlug(slug: string): MasterOccasion | undefined {
  if (!slug) return undefined;
  const clean = slug.toLowerCase().trim().replace(/[\s_]+/g, '-');
  return OCCASION_BY_SLUG[clean];
}

export function getOccasionsByCluster(cluster: OccasionCluster): MasterOccasion[] {
  return MASTER_OCCASIONS.filter(occ => occ.cluster === cluster);
}

export function getAllOccasionSlugs(): string[] {
  return MASTER_OCCASIONS.map(occ => occ.slug);
}
