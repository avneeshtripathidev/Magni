/**
 * Verified Magnevents Artist & Entertainment Category Registry.
 * Defines only genuinely supported service categories, real DB category/sub-category filters,
 * verified INR price tiers, and structured SEO/AI discovery metadata.
 */

export const SEO_CATEGORIES = [
  {
    slug: 'singers',
    shortSlug: 'singers',
    name: 'Live Singers',
    pluralLabel: 'Live Singers',
    dbCategories: ['Singer'],
    genreKeywords: ['Bollywood', 'Acoustic', 'Indie', 'Retro', 'Hindi', 'Sufi', 'Pop'],
    priceRange: '₹4,999 – ₹45,000',
    description: 'Verified solo and duo live vocalists for weddings, house parties, cocktail evenings, and corporate receptions with 0% agency commission.',
    seoTitle: 'Book Verified Live Singers in India | Direct Pricing | Magnevents',
    seoDescription: 'Hire verified live singers across India starting at ₹4,999. Browse real showreels, direct performer rates, and 0% middleman commission with Arrival Guarantee.',
    aliases: ['live-singers', 'singers-for-events'],
  },
  {
    slug: 'live-bands',
    shortSlug: 'live-bands',
    name: 'Live Bands',
    pluralLabel: 'Live Bands',
    dbCategories: ['Live band'],
    genreKeywords: ['Band', 'Ensemble', 'Rock', 'Fusion', 'Bollywood', 'Sufi'],
    priceRange: '₹29,999 – ₹1,20,000',
    description: '4-to-6 piece live bands delivering full-scale concert energy, dynamic stage lighting synergy, and unforgettable crowd participation.',
    seoTitle: 'Book Live Bands for Weddings & Corporate Events | Magnevents',
    seoDescription: 'Book verified 4-6 piece live bands in India for Sangeet, receptions, and corporate galas. Transparent artist pricing with 0% agency markup.',
    aliases: ['bands', 'live-music-bands'],
  },
  {
    slug: 'wedding-singers',
    shortSlug: 'wedding-singers',
    name: 'Wedding Singers',
    pluralLabel: 'Wedding Singers',
    dbCategories: ['Singer'],
    genreKeywords: ['Wedding', 'Sangeet', 'Mehndi', 'Haldi', 'Sufi', 'Bollywood', 'Punjabi'],
    priceRange: '₹9,999 – ₹75,000',
    description: 'Curated vocalists specializing in Indian wedding functions including Sangeet, Mehendi, Haldi, Baraat welcomes, and reception dinners.',
    seoTitle: 'Book Wedding Singers for Sangeet, Mehendi & Reception | Magnevents',
    seoDescription: 'Hire verified Indian wedding singers for Sangeet, Mehendi, Haldi, and receptions with 0% commission and 100% Artist Arrival Guarantee.',
    aliases: ['shaadi-singers'],
  },
  {
    slug: 'wedding-bands',
    shortSlug: 'wedding-bands',
    name: 'Wedding Bands',
    pluralLabel: 'Wedding Bands',
    dbCategories: ['Live band'],
    genreKeywords: ['Wedding', 'Sangeet', 'Sufi', 'Bollywood', 'Punjabi', 'Reception'],
    priceRange: '₹34,999 – ₹1,50,000',
    description: 'Dedicated Sangeet and wedding reception live bands performing multi-lingual Bollywood, Punjabi, Sufi, and retro celebration sets.',
    seoTitle: 'Book Wedding Live Bands for Sangeet & Receptions | Magnevents',
    seoDescription: 'Book verified wedding live bands across Delhi NCR, Mumbai, Jaipur, Udaipur, and Bengaluru with direct performer pricing and backup coverage.',
    aliases: [],
  },
  {
    slug: 'djs',
    shortSlug: 'djs',
    name: 'DJs for Events',
    pluralLabel: 'DJs for Events',
    dbCategories: ['Dj', 'Djs'],
    genreKeywords: ['DJ', 'Bollywood', 'EDM', 'Commercial', 'Hip-Hop', 'Punjabi', 'Techno', 'Sangeet'],
    priceRange: '₹7,999 – ₹55,000',
    description: 'Professional club, wedding, and private party DJs equipped with club-standard consoles, seamless beat-mixing, and custom event playlists.',
    seoTitle: 'Book DJs for Weddings, House Parties & Corporate Events | Magnevents',
    seoDescription: 'Hire verified party and wedding DJs in India with direct rates starting ₹7,999. 0% agency fee and sound setup coordination.',
    aliases: ['djs-for-events', 'dj', 'wedding-djs'],
  },
  {
    slug: 'corporate-event-artists',
    shortSlug: 'corporate-event-artists',
    name: 'Corporate Event Artists',
    pluralLabel: 'Corporate Event Artists',
    dbCategories: ['Singer', 'Live band', 'Anchor', 'Comedian', 'Dj'],
    genreKeywords: ['Corporate', 'Gala', 'Annual', 'Jazz', 'Acoustic', 'Host', 'Standup'],
    priceRange: '₹14,999 – ₹1,25,000',
    description: 'Stage-ready bands, emcees, comedians, and acoustic artists tailored for corporate annual days, townhalls, gala dinners, and product launches.',
    seoTitle: 'Corporate Event Entertainment, Singers & Emcees | Magnevents',
    seoDescription: 'Book verified performers, live bands, corporate anchors, and comedians for corporate galas and team celebrations with GST billing and direct pricing.',
    aliases: ['corporate-artists'],
  },
  {
    slug: 'private-party-singers',
    shortSlug: 'private-party-singers',
    name: 'Private Party Singers',
    pluralLabel: 'Private Party Singers',
    dbCategories: ['Singer'],
    genreKeywords: ['House Party', 'Acoustic', 'Unplugged', 'Birthday', 'Anniversary', 'Farmhouse'],
    priceRange: '₹4,999 – ₹24,999',
    description: 'Intimate acoustic singers and compact live duos built for living rooms, terrace sundowners, birthday milestones, and private farmhouses.',
    seoTitle: 'Book Private Party & House Gig Singers in India | Magnevents',
    seoDescription: 'Hire verified house party and private event singers starting at ₹4,999. Compact plug-and-play acoustics with 0% agency markup.',
    aliases: ['house-party-singers'],
  },
  {
    slug: 'acoustic-duos',
    shortSlug: 'acoustic-duos',
    name: 'Acoustic Duos',
    pluralLabel: 'Acoustic Duos',
    dbCategories: ['Singer', 'Live band', 'Instrumentalist'],
    genreKeywords: ['Acoustic', 'Unplugged', 'Guitar', 'Indie', 'Cocktail', 'Lounge'],
    priceRange: '₹11,999 – ₹34,999',
    description: 'Vocalist + acoustic guitarist or percussionist duos ideal for cocktail dinners, lounge brunches, proposals, and boutique weddings.',
    seoTitle: 'Book Acoustic Duos for Cocktails & House Parties | Magnevents',
    seoDescription: 'Book verified acoustic singer and guitarist duos across India directly at artist prices with 0% middleman fees.',
    aliases: ['unplugged-duos'],
  },
  {
    slug: 'instrumental-musicians',
    shortSlug: 'instrumental-musicians',
    name: 'Instrumental Musicians',
    pluralLabel: 'Instrumental Musicians',
    dbCategories: ['Instrumentalist', 'Musician'],
    genreKeywords: ['Guitarist', 'Violinist', 'Flutist', 'Saxophonist', 'Sitar', 'Tabla', 'Pianist', 'Instrumental'],
    priceRange: '₹6,999 – ₹39,999',
    description: 'Live solo violinists, saxophonists, flutists, sitar players, and percussionists creating refined atmosphere for receptions and cultural evenings.',
    seoTitle: 'Hire Instrumental Musicians, Violinists & Saxophonists | Magnevents',
    seoDescription: 'Book verified live instrumentalists across India for weddings, receptions, and corporate hospitality with transparent direct pricing.',
    aliases: ['musicians'],
  },
  {
    slug: 'guitarists',
    shortSlug: 'guitarists',
    name: 'Guitarists',
    pluralLabel: 'Guitarists',
    dbCategories: ['Instrumentalist', 'Singer', 'Musician'],
    genreKeywords: ['Guitar', 'Guitarist', 'Acoustic', 'Spanish Guitar', 'Fingerstyle'],
    priceRange: '₹5,999 – ₹25,000',
    description: 'Acoustic and electric guitarists delivering instrumental ambient sets, flamenco/classical melodies, or singalong vocal accompaniment.',
    seoTitle: 'Book Live Guitarists for Parties & Weddings | Magnevents',
    seoDescription: 'Find and book verified acoustic and lead guitarists near you with direct pricing and 0% booking markup.',
    aliases: [],
  },
  {
    slug: 'drummers',
    shortSlug: 'drummers',
    name: 'Drummers & Percussionists',
    pluralLabel: 'Drummers & Percussionists',
    dbCategories: ['Instrumentalist', 'Musician', 'Live band'],
    genreKeywords: ['Drums', 'Drummer', 'Percussion', 'Cajon', 'Dhol', 'Tabla', 'Darbuka'],
    priceRange: '₹6,999 – ₹35,000',
    description: 'High-energy live drummers, percussionists, dhol artists, and DJ-percussionists elevating Sangeet dance floors and corporate entries.',
    seoTitle: 'Book Live Drummers, Dhol & Percussionists | Magnevents',
    seoDescription: 'Hire live percussionists, DJ-drummers, and acoustic drummers directly through Magnevents with verified showreels.',
    aliases: ['percussionists'],
  },
  {
    slug: 'classical-musicians',
    shortSlug: 'classical-musicians',
    name: 'Classical Musicians',
    pluralLabel: 'Classical Musicians',
    dbCategories: ['Instrumentalist', 'Singer', 'Musician'],
    genreKeywords: ['Classical', 'Sitar', 'Flute', 'Santoor', 'Shehnai', 'Ghazal', 'Devotional', 'Bhajan'],
    priceRange: '₹8,999 – ₹45,000',
    description: 'Trained Hindustani and Carnatic vocalists, sitarists, flutists, shehnai ensembles, and devotional bhajan performers for sacred & cultural ceremonies.',
    seoTitle: 'Book Classical Musicians, Sitar & Flutists | Magnevents',
    seoDescription: 'Book authentic Indian classical musicians, vocalists, and ceremonial performers with direct pricing on Magnevents.',
    aliases: ['classical-singers'],
  },
  {
    slug: 'bollywood-singers',
    shortSlug: 'bollywood-singers',
    name: 'Bollywood Singers',
    pluralLabel: 'Bollywood Singers',
    dbCategories: ['Singer', 'Live band'],
    genreKeywords: ['Bollywood', 'Retro', 'Hindi', 'Dance', '90s'],
    priceRange: '₹5,999 – ₹65,000',
    description: 'Versatile Bollywood vocalists covering timeless 90s nostalgia, high-energy dance hits, romantic unplugged songs, and mashups.',
    seoTitle: 'Book Verified Bollywood Live Singers in India | Magnevents',
    seoDescription: 'Hire top-rated Bollywood live singers for weddings, parties, and corporate celebrations directly at transparent artist prices.',
    aliases: [],
  },
  {
    slug: 'punjabi-singers',
    shortSlug: 'punjabi-singers',
    name: 'Punjabi Singers',
    pluralLabel: 'Punjabi Singers',
    dbCategories: ['Singer', 'Live band'],
    genreKeywords: ['Punjabi', 'Bhangra', 'Jaggo', 'Dhol', 'Folk'],
    priceRange: '₹9,999 – ₹85,000',
    description: 'Powerhouse Punjabi vocalists bringing high-energy bhangra, Jaggo, Sufi-Punjabi, and blockbuster Sangeet hits to celebration stages.',
    seoTitle: 'Book Punjabi Singers for Sangeet, Baraat & Parties | Magnevents',
    seoDescription: 'Book verified Punjabi live singers and folk performers with 0% agency markup and 100% Artist Arrival Guarantee.',
    aliases: [],
  },
  {
    slug: 'sufi-singers',
    shortSlug: 'sufi-singers',
    name: 'Sufi Singers & Qawwals',
    pluralLabel: 'Sufi Singers',
    dbCategories: ['Singer', 'Live band'],
    genreKeywords: ['Sufi', 'Qawwali', 'Ghazal', 'Mehfil', 'Devotional'],
    priceRange: '₹12,000 – ₹1,20,000',
    description: 'Soulful Sufi vocalists and Qawwali ensembles crafting intimate candlelit Mehfil nights, cocktail receptions, and spiritual concerts.',
    seoTitle: 'Book Sufi Singers & Qawwali Groups in India | Magnevents',
    seoDescription: 'Hire authentic Sufi singers and live Qawwali ensembles directly with transparent pricing and curated showreels.',
    aliases: ['qawwali-singers', 'sufi-ensembles'],
  },
  {
    slug: 'regional-music-performers',
    shortSlug: 'regional-music-performers',
    name: 'Regional Music Performers',
    pluralLabel: 'Regional Music Performers',
    dbCategories: ['Singer', 'Live band', 'Instrumentalist'],
    genreKeywords: ['Rajasthani', 'Marathi', 'Bengali', 'Gujarati', 'Garba', 'Folk', 'Carnatic', 'Regional', 'Tamil', 'Telugu', 'Kannada', 'Marwari'],
    priceRange: '₹7,999 – ₹55,000',
    description: 'Authentic regional folk, Rajasthani Manganiyar, Gujarati Garba, Marathi, Bengali, and South Indian celebration ensembles across every state.',
    seoTitle: 'Book Regional Folk & Cultural Performers in India | Magnevents',
    seoDescription: 'Discover and book authentic regional music artists across Indian states and cities directly with 0% commission.',
    aliases: ['folk-performers', 'regional-singers'],
  },
];

// Additional canonical slugs supported directly in URL resolution without broken 404s
const SLUG_TO_CATEGORY = new Map();
for (const cat of SEO_CATEGORIES) {
  SLUG_TO_CATEGORY.set(cat.slug, cat);
  for (const alias of cat.aliases || []) {
    SLUG_TO_CATEGORY.set(alias, cat);
  }
}

export function getSeoCategoryBySlug(rawSlug) {
  if (!rawSlug) return null;
  const clean = String(rawSlug).toLowerCase().trim();
  return SLUG_TO_CATEGORY.get(clean) || null;
}

export function matchesArtistCategory(artist, seoCat) {
  if (!artist || !seoCat) return false;
  const rawCat = String(artist.category || '').toLowerCase();
  const rawSub = [
    artist.sub_category,
    artist.subCategory,
    ...(Array.isArray(artist.sub_categories) ? artist.sub_categories : []),
    artist.bio,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const matchesDbCat = seoCat.dbCategories.some((c) => rawCat.includes(c.toLowerCase()) || c.toLowerCase().includes(rawCat));
  if (seoCat.slug === 'singers' || seoCat.slug === 'live-bands' || seoCat.slug === 'djs' || seoCat.slug === 'instrumental-musicians' || seoCat.slug === 'corporate-event-artists') {
    return matchesDbCat || seoCat.genreKeywords.some((g) => rawSub.includes(g.toLowerCase()));
  }
  // Genre/occasion specialized categories require genre keyword OR matching DB category + keyword
  return seoCat.genreKeywords.some((g) => rawSub.includes(g.toLowerCase()) || rawCat.includes(g.toLowerCase()));
}
