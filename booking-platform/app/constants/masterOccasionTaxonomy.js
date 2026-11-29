/**
 * MASTER OCCASION, WEDDING, PRIVATE PARTY & FESTIVAL REGISTRY (JS Version for Next.js)
 * For Magnevents (https://www.magnevents.in)
 */

export const MASTER_OCCASIONS = [
  // CLUSTER 1: WEDDING RITUALS
  {
    slug: 'roka',
    name: 'Roka & Engagement Ceremony',
    shortName: 'Roka',
    cluster: 'wedding',
    idealPerformers: ['Singer', 'Acoustic Duo', 'Flutist', 'Violinist', 'Anchor'],
    pricing: { minPrice: 9999, maxPrice: 45000, typicalDurationHours: 3, startingPriceLabel: '₹9,999' },
    soundCurfewInfo: 'Banquet halls and hotels strictly enforce 10:00 PM indoor sound curfew per Indian Supreme Court guidelines.',
    logisticsChecklist: ['Dedicated announcement mic', 'Soft background audio system', 'Artist green room 45 mins prior', '220V power point'],
    faqs: [
      { question: 'What kind of music is best suited for a Roka or Engagement ceremony?', answer: 'Acoustic Bollywood unplugged singers, soft ghazal vocalists, or solo instrumentalists (violinist, flutist) are ideal.' },
      { question: 'Can the artist customize songs for the ring exchange moment?', answer: 'Yes, our verified artists happily curate personalized tracks for the couple’s entrance and ring ceremony moment.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Live Singers & Artists for Roka Ceremony in {City} | Magnevents',
      metaDescriptionTemplate: 'Book verified live singers, acoustic duos, and anchors for your Roka & engagement in {City} from {StartingPrice}. Direct artist booking with 0% middleman fees.',
      h1Template: 'Live Artists & Entertainment for Roka in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['haldi', 'mehendi', 'sangeet', 'cocktail', 'wedding-reception']
  },
  {
    slug: 'haldi',
    name: 'Haldi Ceremony & Phoolon Ki Holi',
    shortName: 'Haldi',
    cluster: 'wedding',
    idealPerformers: ['Live Dhol', 'Folk Singer', 'Acoustic Band', 'DJ', 'Anchor'],
    pricing: { minPrice: 12000, maxPrice: 55000, typicalDurationHours: 3, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Haldi events are typically daytime rituals (10:00 AM – 3:00 PM). Ensure outdoor lawn volume is maintained within daytime limits (55 dB).',
    logisticsChecklist: ['Water-protected staging area', 'Covered canopy for DJ console', 'Dual live Punjabi dhol players', 'Wireless handheld mics'],
    faqs: [
      { question: 'How do live artists handle turmeric or water splashes during Haldi?', answer: 'Artists perform from a raised, covered dry zone safe from colors and splashes while keeping high-energy engagement.' },
      { question: 'Can we book live Dhol players along with a singer for Haldi in {City}?', answer: 'Yes! Magnevents offers seamless combos featuring live Punjabi dhol teams with energetic Bollywood & folk singers.' }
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
    pricing: { minPrice: 11000, maxPrice: 60000, typicalDurationHours: 4, startingPriceLabel: '₹11,000' },
    soundCurfewInfo: 'Mehendi rituals extending into the evening must lower outdoor amplification by 10:00 PM per Supreme Court guidelines.',
    logisticsChecklist: ['Warm stage lighting', 'Interactive female anchor for boliyan', 'PA system with twin wireless mics', 'Sound check 1 hour prior'],
    faqs: [
      { question: 'What songs do Mehendi singers perform in {City}?', answer: 'Performers specialize in traditional wedding folk, Punjabi Tappe, Rajasthani Ghoomar, Bollywood Mehendi anthems, and unplugged retro hits.' },
      { question: 'Does the artist bring their own sound system?', answer: 'You can choose between artist-only booking or a complete turn-key artist + sound package.' }
    ],
    seoTemplates: {
      titleTemplate: 'Book Mehendi Ceremony Singers & Live Bands in {City} | Magnevents',
      metaDescriptionTemplate: 'Book popular Mehendi singers, ladies sangeet artists, and folk performers in {City} from {StartingPrice}. Verified availability with instant quotes.',
      h1Template: 'Live Mehendi Singers & Ladies Sangeet in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['haldi', 'sangeet', 'cocktail', 'wedding-reception']
  },
  {
    slug: 'sangeet',
    name: 'Sangeet Sandhya & Grand Dance Night',
    shortName: 'Sangeet',
    cluster: 'wedding',
    idealPerformers: ['Live band', 'Bollywood Singer', 'DJ', 'Anchor', 'Dhol'],
    pricing: { minPrice: 19999, maxPrice: 180000, typicalDurationHours: 4, startingPriceLabel: '₹19,999' },
    soundCurfewInfo: 'Strict 10:00 PM cutoff applies to open-air banquet lawns. Indoor soundproof ballrooms allow high-energy DJ and live band sets past midnight.',
    logisticsChecklist: ['Minimum 16x12 ft stage with drum riser', 'Digital 16+ channel sound mixer', 'Stage monitors and moving head lighting', 'Direct input for choreography tracks'],
    faqs: [
      { question: 'Can the Sangeet live band coordinate with family choreography dances?', answer: 'Yes! Artists coordinate with family choreographers and alternate live sets with DJ tracks.' },
      { question: 'How early does the live band arrive for sound check?', answer: 'Technical teams arrive 3 hours in advance to sound check all lines and instruments.' }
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
    pricing: { minPrice: 18000, maxPrice: 150000, typicalDurationHours: 4, startingPriceLabel: '₹18,000' },
    soundCurfewInfo: 'Indoor soundproofed banquet or club halls allow unrestricted commercial and EDM music through late night.',
    logisticsChecklist: ['Club standard Pioneer DJ console', 'Dual 18-inch subwoofers', 'Wireless roaming sax mic', 'Haze/smoke and intelligent lighting'],
    faqs: [
      { question: 'Can we book a live Saxophonist to perform with the DJ for a Cocktail night?', answer: 'Yes! The DJ + Live Saxophone hybrid act is one of our most requested cocktail formats across India.' }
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
    pricing: { minPrice: 15000, maxPrice: 90000, typicalDurationHours: 4, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Private villas and farmhouse properties offer greater flexibility; move indoors after 10 PM.',
    logisticsChecklist: ['Compact high-output portable PA', 'Wireless mics for party games', 'Private artist resting lounge'],
    faqs: [{ question: 'Can we hire a standup comedian for an intimate bachelor party in {City}?', answer: 'Yes! We have curated standup comedians who perform hilarious customized roast sets for private gatherings.' }],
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
    pricing: { minPrice: 15000, maxPrice: 75000, typicalDurationHours: 2.5, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Street and transit processions must comply with municipal decibel limits and police procession permissions.',
    logisticsChecklist: ['Mobile power generator for moving sound trolley', 'Traditional illuminated dhol costumes', 'Clear procession route coordination'],
    faqs: [{ question: 'How many dhol players are recommended for a grand wedding Baraat?', answer: 'A 4-to-6 member live Punjabi dhol squad paired with a mobile sound console creates the perfect energetic entrance.' }],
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
    pricing: { minPrice: 12000, maxPrice: 50000, typicalDurationHours: 2, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Ceremonial audio focused tightly on main stage with high acoustic clarity.',
    logisticsChecklist: ['Synchronized cues with hydraulic/pyro entry', 'Condenser mics for Indian classical instruments', 'Direct line out for videography'],
    faqs: [{ question: 'Can the violinist play live theme music during the couple’s Varmala entry?', answer: 'Yes! Live symphony violinists playing royal cinematic tracks (Din Shagna Da, Jodha Akbar) make the moment magical.' }],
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
    pricing: { minPrice: 15000, maxPrice: 65000, typicalDurationHours: 3, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Night pheras post-10 PM use intimate mandap-focused amplification so rituals proceed serenely without violating local regulations.',
    logisticsChecklist: ['Low-volume, high-clarity sound system around Mandap', 'Traditional floor baithak seating with white linen', 'Dedicated mic for the Pandit seamlessly mixed with live ragas'],
    faqs: [{ question: 'Can the classical musicians explain the meaning of the 7 Pheras through music?', answer: 'Yes! Our Vedic musical groups provide soothing musical explanations of the 7 sacred vows.' }],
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
    pricing: { minPrice: 22000, maxPrice: 250000, typicalDurationHours: 4, startingPriceLabel: '₹22,000' },
    soundCurfewInfo: '5-star hotel ballrooms provide full soundproofing. Outdoor lawn amplification transitions to ambient levels by 10 PM.',
    logisticsChecklist: ['Grand stage setup with balanced acoustics', 'Dual wireless mics for speeches', 'Dedicated audio technician on duty', 'Sound check 2 hours prior'],
    faqs: [{ question: 'What is the best entertainment format for a formal wedding reception in {City}?', answer: 'A multi-part flow works best: live acoustic jazz or violin during guest arrivals, followed by a headline Bollywood/Sufi band, concluding with a DJ set.' }],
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
    pricing: { minPrice: 25000, maxPrice: 200000, typicalDurationHours: 3.5, startingPriceLabel: '₹25,000' },
    soundCurfewInfo: 'Sham-e-Sufi setups utilize inward directional sound to maximize acoustic warmth while respecting residential sound norms.',
    logisticsChecklist: ['Traditional Baithak floor stage', 'Minimum 8 mic inputs for harmonium, tabla, dholak, and chorus', 'Warm Moroccan lantern lighting'],
    faqs: [{ question: 'Which popular Sufi and Qawwali songs do bands perform?', answer: 'Bands perform timeless classics: Kun Faya Kun, Chaap Tilak, Afreen Afreen, Dama Dam Mast Qalandar, and Nit Khair Manga.' }],
    seoTemplates: {
      titleTemplate: 'Book Sufi Rock Bands & Qawwali Singers in {City} | Magnevents',
      metaDescriptionTemplate: 'Book enchanting Sufi rock bands and authentic Qawwali troupes in {City} from {StartingPrice}. Direct booking with 0% agency commission.',
      h1Template: 'Sufi & Qawwali Wedding Nights in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['sangeet', 'wedding-reception', 'cocktail']
  },

  // CLUSTER 2: PRIVATE PARTIES
  {
    slug: 'house-party',
    name: 'House Party & Living Room Concert',
    shortName: 'House Party',
    cluster: 'private-party',
    idealPerformers: ['Acoustic Singer', 'Guitarist-Vocalist', 'Compact DJ', 'Solo Musician'],
    pricing: { minPrice: 5999, maxPrice: 28000, typicalDurationHours: 3, startingPriceLabel: '₹5,999' },
    soundCurfewInfo: 'Residential apartment rules mandate keeping music under 45-50 dB after 10 PM. Acoustic performers with compact column PAs are apartment-safe.',
    logisticsChecklist: ['Compact column PA system (zero clutter)', 'Single 3-pin 5A power plug', 'Stool/chair for guitarist', 'Interactive living room format'],
    faqs: [
      { question: 'Will the live music be too loud for an apartment flat in {City}?', answer: 'Not at all! Our acoustic singers specialize in intimate, controlled-volume gigs that won’t disturb your neighbors.' },
      { question: 'Can guests request their favorite retro and Bollywood songs live?', answer: 'Yes! Living room gigs are highly interactive where guests can request tracks on the fly.' }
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
    pricing: { minPrice: 7999, maxPrice: 35000, typicalDurationHours: 3, startingPriceLabel: '₹7,999' },
    soundCurfewInfo: 'Position rooftop speakers facing inwards away from neighboring buildings; switch to acoustic jams after 10:00 PM.',
    logisticsChecklist: ['Weather-protected canopy', 'Heavy-duty extension cords with surge protection', 'Weighted mic stands against wind gusts'],
    faqs: [{ question: 'What is the best musical format for a rooftop gathering in {City}?', answer: 'An acoustic guitar + cajon duo or an indie singer performing Bollywood unplugged and pop hits is the top choice.' }],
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
    pricing: { minPrice: 15000, maxPrice: 95000, typicalDurationHours: 4, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Farmhouses offer greater acoustic distance; outdoor volume should still respect local rural police regulations.',
    logisticsChecklist: ['Generator backup (15kVA+) to prevent rural voltage drops', 'Raised wooden platform or paved lawn stage', 'Full PA system with dual subwoofers'],
    faqs: [{ question: 'Do artists travel to out-of-city farmhouses around {City}?', answer: 'Yes! Our artists regularly travel to private farmhouses, resorts, and villas with all technical sound equipment included.' }],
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
    pricing: { minPrice: 14000, maxPrice: 85000, typicalDurationHours: 4, startingPriceLabel: '₹14,000' },
    soundCurfewInfo: 'Daytime pool events (2 PM – 7 PM). Keep electrical gear at a strict 15-foot safety perimeter from water edges.',
    logisticsChecklist: ['Elevated dry deck at 15ft minimum from water', 'Waterproof cable protectors and RCD breakers', 'High-energy wireless mic for party host'],
    faqs: [{ question: 'Can the DJ play music poolside without electrical danger?', answer: 'Yes. Our crews utilize RCD safety breakers, waterproof cable ramps, and elevated platforms for complete safety.' }],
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
    pricing: { minPrice: 6500, maxPrice: 30000, typicalDurationHours: 2.5, startingPriceLabel: '₹6,500' },
    soundCurfewInfo: 'Keep speaker volume soft (under 65 dB) to keep toddlers comfortable without acoustic shock.',
    logisticsChecklist: ['Child-safe wireless microphone', 'Open carpeted area for interactive games', 'Soft nursery rhyme & upbeat Bollywood background music'],
    faqs: [{ question: 'What entertainers are recommended for a 1st birthday party?', answer: 'An interactive kids game anchor combined with an illusion magician keeps both children and parents engaged.' }],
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
    pricing: { minPrice: 10000, maxPrice: 65000, typicalDurationHours: 3, startingPriceLabel: '₹10,000' },
    soundCurfewInfo: 'Maintains pleasant conversational acoustics with clear vocal projection and warm mid-tones.',
    logisticsChecklist: ['Curated 70s, 80s, and 90s Kishore Kumar & RD Burman setlist', 'High-fidelity vocal mic', 'Comfortable seating arrangement'],
    faqs: [{ question: 'Can the singer perform specific Kishore Kumar and RD Burman songs requested by our parents?', answer: 'Yes! Our retro Bollywood vocalists are masters of golden era classics and welcome custom song requests.' }],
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
    pricing: { minPrice: 8500, maxPrice: 50000, typicalDurationHours: 3, startingPriceLabel: '₹8,500' },
    soundCurfewInfo: 'Standard 10 PM indoor sound rules apply. Soft romantic acoustics fit seamlessly into restaurant private dining rooms.',
    logisticsChecklist: ['Romantic couple entry song pre-arranged', 'Subtle ambient sound setup with zero intrusive cabling', 'Wireless mic for toasts'],
    faqs: [{ question: 'Can the singer perform our wedding song during cake cutting?', answer: 'Absolutely! Our artists coordinate in advance to perform your special anthem live for cake-cutting and couple dance.' }],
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
    pricing: { minPrice: 7500, maxPrice: 35000, typicalDurationHours: 2.5, startingPriceLabel: '₹7,500' },
    soundCurfewInfo: 'Gentle, soothing sound levels under 60 dB ensure the mother-to-be is relaxed throughout the event.',
    logisticsChecklist: ['Gentle acoustic background setup', 'Games emcee for family guessing games', 'Dedicated mic for elder blessings'],
    faqs: [{ question: 'Do you offer performers who sing traditional Godh Bharai folk songs in {City}?', answer: 'Yes! We have vocalists specializing in traditional regional Godh Bharai songs, suhar geet, and celebratory family melodies.' }],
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
    pricing: { minPrice: 5000, maxPrice: 22000, typicalDurationHours: 2.5, startingPriceLabel: '₹5,000' },
    soundCurfewInfo: 'Daytime restaurant private dining rooms and club halls (12 PM – 4 PM). Compact sound systems ensure easy conversation.',
    logisticsChecklist: ['Compact plug-and-play amplifier', 'Fun interactive game hosting gear', 'Curated mix of 90s Bollywood and Punjabi hits'],
    faqs: [{ question: 'Can the singer host musical games like Antakshari and Tambola?', answer: 'Yes! Our performers lead interactive Antakshari rounds and tambola musical cues during the kitty party.' }],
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
    pricing: { minPrice: 8000, maxPrice: 40000, typicalDurationHours: 3, startingPriceLabel: '₹8,000' },
    soundCurfewInfo: 'Calibrated for all generations from grandparents to toddlers.',
    logisticsChecklist: ['Dual wireless mics for karaoke participation', 'Wide repertoire from 1960s golden oldies to 2026 hits', 'Minimal equipment footprint'],
    faqs: [{ question: 'Can the artist bring a karaoke setup for family members to sing along?', answer: 'Yes! We offer live singer + karaoke packages equipped with guest mics and lyric screens for high-energy family singing.' }],
    seoTemplates: {
      titleTemplate: 'Book Live Singers for Family Reunion in {City} | Magnevents',
      metaDescriptionTemplate: 'Book versatile live singers and karaoke hosts for family reunions in {City} from {StartingPrice}. Verified performers with 100% arrival guarantee.',
      h1Template: 'Live Singers & Entertainment for Family Reunions in {City}'
    },
    activeMonths: [],
    relatedOccasions: ['house-party', '50th-birthday', 'wedding-anniversary']
  },

  // CLUSTER 3: YEAR-END & NEW YEAR SURGE
  {
    slug: 'christmas-party',
    name: 'Christmas Eve & Day Live Celebration',
    shortName: 'Christmas Party',
    cluster: 'year-end',
    idealPerformers: ['Jazz & Carol Band', 'Acoustic Singer', 'Western Vocalist', 'Saxophonist', 'DJ'],
    pricing: { minPrice: 15000, maxPrice: 120000, typicalDurationHours: 3.5, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Christmas Eve dinner services in cafes and restaurants adhere to midnight festive extensions where granted.',
    logisticsChecklist: ['Festive carols and jazz standards setlist', 'Acoustic keyboard with warm amplification', 'Early sound check before dinner rush'],
    faqs: [{ question: 'Do you provide live jazz bands or carol vocalists for Christmas dinners in {City}?', answer: 'Yes! We offer solo jazz saxophonists, acoustic duos, and 4-piece holiday bands performing classic Christmas carols.' }],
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
    pricing: { minPrice: 35000, maxPrice: 400000, typicalDurationHours: 5, startingPriceLabel: '₹35,000' },
    soundCurfewInfo: 'Special municipal / police NYE sound extension permissions usually permit music until 12:30 AM or 1:00 AM.',
    logisticsChecklist: ['High-power concert line array audio with dual 21-inch subwoofers', 'Midnight countdown synchronizer', 'Backstage green room access', 'Dual redundant laptops and DJ decks'],
    faqs: [
      { question: 'How early should we book a DJ or live band for New Year’s Eve in {City}?', answer: 'NYE artists are booked 3 to 6 weeks in advance due to massive surge demand across clubs, hotels, and farmhouse bashes.' },
      { question: 'Does the artist perform right through the midnight countdown moment?', answer: 'Yes! The artist builds up tempo towards 11:59 PM, orchestrating the live crowd countdown to 12:00 AM.' }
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
    pricing: { minPrice: 12000, maxPrice: 65000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Daytime sunshine acoustic music (12:00 PM – 4:00 PM) calibrated for relaxing outdoor lawns and cafe brunches.',
    logisticsChecklist: ['Pleasant outdoor acoustic coverage', 'Shaded performance zone', 'Curated chill-out lounge and acoustic pop setlist'],
    faqs: [{ question: 'What is the ideal vibe for a 1st Jan New Year brunch?', answer: 'Smooth acoustic guitar, sax melodies, and soothing vocal covers of popular English and Hindi hits create a refreshing, joyful start to the new year.' }],
    seoTemplates: {
      titleTemplate: 'Book New Year Day 1 Jan Brunch Singers & Musicians in {City} | Magnevents',
      metaDescriptionTemplate: 'Book relaxing acoustic duos, saxophonists, and singers for 1st Jan New Year brunch in {City} from {StartingPrice}. Direct artist booking with zero markup.',
      h1Template: 'New Year Day 1st Jan Brunch Live Music in {City}'
    },
    activeMonths: [11, 12, 1],
    peakWindow: { startMonth: 12, startDay: 20, endMonth: 1, endDay: 2 },
    relatedOccasions: ['nye-party', 'christmas-party']
  },

  // CLUSTER 4: 12-MONTH INDIAN FESTIVAL CALENDAR
  {
    slug: 'lohri',
    name: 'Lohri Celebration & Bonfire Folk Night',
    shortName: 'Lohri',
    cluster: 'festival',
    idealPerformers: ['Punjabi Folk Singer', 'Live Dhol Squad', 'Giddha Troupe', 'DJ'],
    pricing: { minPrice: 14000, maxPrice: 75000, typicalDurationHours: 3, startingPriceLabel: '₹14,000' },
    soundCurfewInfo: 'Bonfire gatherings require outdoor speakers directed away from residential quarters, observing 10 PM moderation.',
    logisticsChecklist: ['Safe perimeter between bonfire and audio equipment', 'Live Punjabi dhol team for Parikrama', 'Wireless mics for Sundar Mundariye boliyan'],
    faqs: [{ question: 'Can we book a live Punjabi singer who sings traditional Lohri songs in {City}?', answer: 'Yes! Our Punjabi folk artists perform traditional Lohri songs followed by high-energy Bhangra and dance tracks.' }],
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
    pricing: { minPrice: 9000, maxPrice: 45000, typicalDurationHours: 4, startingPriceLabel: '₹9,000' },
    soundCurfewInfo: 'Daytime rooftop sound systems (10 AM – 6 PM) celebrating kite competitions with Gujarati and Bollywood music.',
    logisticsChecklist: ['Rooftop setup protected from kite string (manja)', 'High-throw horn/PA speakers for terrace dispersion', 'Kai Po Che and Garba playlists'],
    faqs: [{ question: 'Can the DJ play high-energy Kai Po Che and Garba tracks on our terrace in {City}?', answer: 'Yes! Our Sankranti DJs specialize in rooftop kite-flying sets loaded with folk beats and Bollywood celebration songs.' }],
    seoTemplates: {
      titleTemplate: 'Book Makar Sankranti Terrace DJs & Folk Artists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book festive rooftop DJs and live musicians for Makar Sankranti & Uttarayan in {City} from {StartingPrice}. Instant direct quotes with zero fees.',
      h1Template: 'Makar Sankranti & Uttarayan Live Entertainment in {City}'
    },
    activeMonths: [12, 1],
    peakWindow: { startMonth: 1, startDay: 1, endMonth: 1, endDay: 15 },
    relatedOccasions: ['lohri', 'terrace-party']
  },
  {
    slug: 'valentines-day',
    name: 'Valentine’s Day Romantic Live Music',
    shortName: 'Valentine’s Day',
    cluster: 'festival',
    idealPerformers: ['Acoustic Romantic Singer', 'Violinist', 'Saxophonist', 'Acoustic Duo'],
    pricing: { minPrice: 10000, maxPrice: 50000, typicalDurationHours: 3, startingPriceLabel: '₹10,000' },
    soundCurfewInfo: 'Intimate dining volume levels under 65 dB to maintain candle-light romantic ambiance.',
    logisticsChecklist: ['Heartfelt acoustic setlist (Ed Sheeran, Arijit Singh, Atif Aslam)', 'Subtle lighting and compact acoustic footprint', 'Table-to-table violin serenades'],
    faqs: [{ question: 'Can a violinist roam between dining tables to play romantic songs for couples?', answer: 'Yes! Roaming wireless acoustic violinists and saxophonists are our #1 requested Valentine’s format for restaurants and cafes in {City}.' }],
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
    pricing: { minPrice: 20000, maxPrice: 160000, typicalDurationHours: 4.5, startingPriceLabel: '₹20,000' },
    soundCurfewInfo: 'Daytime celebrations (9 AM – 3 PM). High-decibel outdoor sound permitted per daytime limits with standard municipal permissions.',
    logisticsChecklist: ['Elevated waterproof stage setup away from water cannons', 'Outdoor line array with deep subwoofers for rain dance', 'Multiple live Punjabi dhol players for non-stop energy'],
    faqs: [
      { question: 'Are the sound equipment and DJ protected from organic gulal and water?', answer: 'Yes. Our production crews use transparent acrylic shields, elevated platforms, and waterproof covers ensuring 100% equipment safety.' },
      { question: 'Can we book a live dhol team alongside the Holi DJ in {City}?', answer: 'Yes! The DJ + Live Dhol Jugalbandi is the biggest attraction for Holi rain dances and farmhouse parties across {City}.' }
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
    pricing: { minPrice: 15000, maxPrice: 80000, typicalDurationHours: 3, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Traditional harvest festival celebration observed in club lawns, hotels, and community centers.',
    logisticsChecklist: ['Wooden stage for live Bhangra footwork', 'Acoustic mics for dholak, chimta, and algozey', 'Authentic Punjabi ceremonial attire'],
    faqs: [{ question: 'Can we book a traditional Bhangra troupe along with live singers?', answer: 'Yes! We provide full cultural ensembles featuring synchronized Bhangra dancers, dhol teams, and Punjabi folk vocalists.' }],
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
    pricing: { minPrice: 12000, maxPrice: 65000, typicalDurationHours: 3.5, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Midnight Krishna Janmotsav prayers at temples and societies must use directional indoor speakers after 10 PM.',
    logisticsChecklist: ['Traditional floor baithak setup with velvet carpet', 'Harmonium, tabla, flute, and octapad inputs', 'Live Krishna aarti repertoire'],
    faqs: [{ question: 'Can the bhajan group sing until midnight for Krishna Janmotsav in {City}?', answer: 'Yes! Our devotional artists regularly perform special midnight vigil sets with sweet Krishna aartis and soul-stirring bhajans.' }],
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
    pricing: { minPrice: 16000, maxPrice: 95000, typicalDurationHours: 4, startingPriceLabel: '₹16,000' },
    soundCurfewInfo: 'Aagaman and Visarjan processions must follow local police procession routes and designated decibel curfews.',
    logisticsChecklist: ['Synchronized Dhol-Tasha squad (8 to 25 instruments)', 'Traditional Maharashtrian attire with saffron phetas', 'Sound vehicle integration with wireless mic for aarti'],
    faqs: [{ question: 'Can we book an authentic Nashik Dhol Tasha Pathak for Ganpati Visarjan in {City}?', answer: 'Yes! We feature vetted, thunderous Dhol Tasha squads that bring electrifying energy to Ganesh processions.' }],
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
    pricing: { minPrice: 25000, maxPrice: 250000, typicalDurationHours: 4, startingPriceLabel: '₹25,000' },
    soundCurfewInfo: 'Outdoor Garba grounds in various states receive designated curfew relaxations until midnight during the 9 nights of Navratri.',
    logisticsChecklist: ['Grand orchestra stage with multiple vocalists, octapad, and acoustic dhol', '360-degree ground sound distribution for circular dancing crowds', 'Vocal in-ear monitors for lead Garba singers'],
    faqs: [{ question: 'Do your Garba singers perform both traditional Gujarati Chogada/Sanedo and Bollywood tracks?', answer: 'Yes! Our authentic Garba troupes perform seamless transitions from traditional Dakla rhythms to trending Bollywood Dandiya hits.' }],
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
    pricing: { minPrice: 15000, maxPrice: 120000, typicalDurationHours: 3.5, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Pandal cultural stages follow local municipal guidelines, typically concluding open-air amplification by 10:00 PM.',
    logisticsChecklist: ['Traditional Bengali Dhak ensemble for ceremonial Dhunuchi dance', 'High-grade microphones for acoustic instruments', 'Punctual technical check completed before evening Sandhya Aarti'],
    faqs: [{ question: 'Can we book traditional Dhakis (Dhak players) for our Durga Puja pandal in {City}?', answer: 'Yes! We provide master Dhak troupes who perform energetic ceremonial rhythms for Bodhon, Sandhi Puja, and Sindoor Khela.' }],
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
    pricing: { minPrice: 8000, maxPrice: 40000, typicalDurationHours: 2.5, startingPriceLabel: '₹8,000' },
    soundCurfewInfo: 'Terrace and society gatherings timed around evening moonrise (7:30 PM – 10:00 PM), comfortably finishing before curfew.',
    logisticsChecklist: ['Romantic Bollywood repertoire celebrating marital devotion', 'Warm acoustic speaker setup for terrace or garden society gatherings', 'Special song cue for the moon sighting moment'],
    faqs: [{ question: 'Can the singer perform live during the Karwa Chauth moon sighting and puja?', answer: 'Yes! Our artists specialize in romantic, devotional melodies that accompany the evening thali rituals and moon-sighting dinner.' }],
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
    pricing: { minPrice: 12000, maxPrice: 75000, typicalDurationHours: 4, startingPriceLabel: '₹12,000' },
    soundCurfewInfo: 'Diwali private farmhouse and terrace parties must moderate outdoor sound by 10 PM or shift into living room card-table areas.',
    logisticsChecklist: ['Ambient lounge sound that doesn’t overpower card table conversations', 'Deep house Bollywood acoustic remixes', 'Warm lighting coordination with festive diyas'],
    faqs: [{ question: 'How do performers adapt music for a Diwali card / taash party?', answer: 'Our artists provide balanced ambient music—starting with soulful acoustic covers during drinks, keeping volume conversational around card tables, and ramping up energy later.' }],
    seoTemplates: {
      titleTemplate: 'Book Diwali Party Singers & Lounge DJs in {City} | Magnevents',
      metaDescriptionTemplate: 'Book elegant live singers, saxophonists, and lounge DJs for Diwali Taash parties in {City} from {StartingPrice}. Direct artist booking with 0% markup.',
      h1Template: 'Diwali Party & Taash Night Live Entertainment in {City}'
    },
    activeMonths: [10, 11],
    peakWindow: { startMonth: 10, startDay: 20, endMonth: 11, endDay: 15 },
    relatedOccasions: ['house-party', 'terrace-party', 'christmas-party']
  },

  // CLUSTER 5: CORPORATE, CAMPUS & COMMERCIAL EVENTS
  {
    slug: 'corporate-annual-day',
    name: 'Corporate Annual Day & Awards Night',
    shortName: 'Corporate Annual Day',
    cluster: 'corporate',
    idealPerformers: ['Corporate Emcee / Anchor', 'Headline Live Band', 'Celebrity Standup Comedian', 'DJ'],
    pricing: { minPrice: 25000, maxPrice: 350000, typicalDurationHours: 4.5, startingPriceLabel: '₹25,000' },
    soundCurfewInfo: 'Hotel convention centers and auditorium events run until 11 PM or midnight per hotel banquet license.',
    logisticsChecklist: ['Wireless podium and lapel mic systems for executive speeches', 'Dedicated AV sound engineer for awards audio stings', 'Strict compliance with company brand guidelines'],
    faqs: [
      { question: 'Can you provide GST-compliant invoices for corporate artist bookings in {City}?', answer: 'Yes! Magnevents provides 100% compliant GST invoicing, corporate vendor onboarding, and formal contracts for enterprise clients.' },
      { question: 'Can the emcee conduct engaging team-building games between awards?', answer: 'Our corporate emcees specialize in high-energy corporate engagement, trivia, leadership banter, and seamless stage timing.' }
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
    pricing: { minPrice: 20000, maxPrice: 180000, typicalDurationHours: 3.5, startingPriceLabel: '₹20,000' },
    soundCurfewInfo: 'Sound levels engineered for sophisticated networking and business discussion without ear fatigue.',
    logisticsChecklist: ['Discreet column PA system with uniform room dispersion', 'Elegant black-tie / formal stage presence', 'Instrumental covers of classic rock and jazz'],
    faqs: [{ question: 'What is the best musical act for an international corporate delegation dinner?', answer: 'An instrumental trio (Saxophone, Electric Violin, Keyboard) performing timeless global classics provides the ideal prestige ambiance.' }],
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
    pricing: { minPrice: 22000, maxPrice: 200000, typicalDurationHours: 3, startingPriceLabel: '₹22,000' },
    soundCurfewInfo: 'Mall atriums, expo centers, and convention centers follow indoor commercial sound regulations.',
    logisticsChecklist: ['Synchronized reveal soundtrack cued with curtain drops or laser mapping', 'Charismatic emcee briefed on brand USPs', 'Technical rehearsal 3 hours prior'],
    faqs: [{ question: 'Can the emcee memorize and present our technical product script?', answer: 'Yes! Our professional corporate anchors review client briefing decks in advance to deliver articulate brand presentations.' }],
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
    pricing: { minPrice: 35000, maxPrice: 500000, typicalDurationHours: 4, startingPriceLabel: '₹35,000' },
    soundCurfewInfo: 'College campus outdoor grounds must follow strict 10 PM sound curfew or obtain explicit district magistrate sound permissions.',
    logisticsChecklist: ['Heavy-duty concert stage with barricaded perimeter', 'Massive concert line array with subwoofers', 'Full artist rider compliance', 'Security liaison for crowd management'],
    faqs: [{ question: 'How do you handle technical artist riders for college cultural fests in {City}?', answer: 'Our production team liaises directly with artist management and your college student council to ensure 100% rider compliance within budget.' }],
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
    pricing: { minPrice: 15000, maxPrice: 75000, typicalDurationHours: 4, startingPriceLabel: '₹15,000' },
    soundCurfewInfo: 'Outdoor sunset events (4:30 PM – 8:30 PM) providing optimal golden-hour musical experience without curfew friction.',
    logisticsChecklist: ['Tropical house, afrobeat, and organic downtempo playlist', 'Warm sunlight-friendly visual staging', 'Wireless saxophone and bongo integration with DJ mixer'],
    faqs: [{ question: 'What music works best for a sunset sundowner in {City}?', answer: 'Deep melodic house, live saxophone solos over lounge beats, and acoustic pop covers create an unforgettable sunset atmosphere.' }],
    seoTemplates: {
      titleTemplate: 'Book Sundowner DJs & Live Saxophonists in {City} | Magnevents',
      metaDescriptionTemplate: 'Book chillout lounge DJs, live saxophonists, and percussionists for sundowner sessions in {City} from {StartingPrice}. Direct artist booking with 0% agency fees.',
      h1Template: 'Sundowner DJs & Live Musicians in {City}'
    },
    activeMonths: [10, 11, 12, 1, 2, 3, 4],
    relatedOccasions: ['pool-party', 'terrace-party', 'cocktail']
  }
];

export const OCCASION_BY_SLUG = MASTER_OCCASIONS.reduce((acc, occ) => {
  acc[occ.slug] = occ;
  return acc;
}, {});

export function getOccasionBySlug(slug) {
  if (!slug) return undefined;
  const clean = slug.toLowerCase().trim().replace(/[\s_]+/g, '-');
  return OCCASION_BY_SLUG[clean];
}

export function getOccasionsByCluster(cluster) {
  return MASTER_OCCASIONS.filter(occ => occ.cluster === cluster);
}

export function getAllOccasionSlugs() {
  return MASTER_OCCASIONS.map(occ => occ.slug);
}
