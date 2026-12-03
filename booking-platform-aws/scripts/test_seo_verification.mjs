async function run() {
  const tests = [
    { name: 'Root URL', url: 'http://localhost:3000/' },
    { name: 'Trailing slash redirect', url: 'http://localhost:3000/artists/' },
    { name: 'Search Query Noindex', url: 'http://localhost:3000/artists?category=Band' },
    { name: 'AI Search Query Noindex', url: 'http://localhost:3000/ai-search?q=singer+at+home' },
    { name: 'Canonical Artist Profile', url: 'http://localhost:3000/artist/rdm-live-21' },
    { name: 'Legacy Slug Redirect (/artist/ridam)', url: 'http://localhost:3000/artist/ridam' },
    { name: 'Space Slug Redirect (/artist/AAA%20live)', url: 'http://localhost:3000/artist/AAA%20live' },
    { name: 'Legacy Name Redirect (/artist/harshit-singh)', url: 'http://localhost:3000/artist/harshit-singh' },
    { name: 'Nonexistent Artist 404', url: 'http://localhost:3000/artist/non-existent-random-profile-999' },
    { name: 'Ichalkaranji Programmatic Page', url: 'http://localhost:3000/birthday-singer-in-ichalkaranji' },
    { name: 'Deogarh Programmatic Page', url: 'http://localhost:3000/wedding-dj-in-deogarh-odisha' },
    { name: 'Sitemap Index', url: 'http://localhost:3000/sitemap.xml' },
    { name: 'Artists Sitemap', url: 'http://localhost:3000/sitemaps/sitemap-artists.xml' },
  ];

  console.log('=== Starting Enterprise SEO & Routing Verification ===\n');
  for (const t of tests) {
    try {
      const res = await fetch(t.url, { redirect: 'manual' });
      const status = res.status;
      const location = res.headers.get('location');
      const robots = res.headers.get('x-robots-tag');
      let details = '';
      if (status >= 300 && status < 400) details = '-> Redirects to: ' + location;
      if (robots) details += ' | X-Robots-Tag: ' + robots;
      console.log(`[HTTP ${status}] ${t.name}\n  URL: ${t.url} ${details}\n`);
    } catch (err) {
      console.log(`[ERROR] ${t.name}: ${err.message}\n`);
    }
  }

  console.log('=== Content & Tag Verification ===\n');
  try {
    // 1. Artist canonical
    const artistRes = await fetch('http://localhost:3000/artist/rdm-live-21');
    const artistHtml = await artistRes.text();
    const canonicalMatch = artistHtml.match(/<link[^>]+rel=["']canonical["'][^>]*>/i);
    console.log('1. Artist Profile Canonical Tag:');
    console.log('   ', canonicalMatch ? canonicalMatch[0] : 'NOT FOUND');

    // 2. Ichalkaranji
    const ichalRes = await fetch('http://localhost:3000/birthday-singer-in-ichalkaranji');
    const ichalHtml = await ichalRes.text();
    const hasSouthDelhi1 = /South Delhi|Vasant Kunj|Hauz Khas|Aerocity/i.test(ichalHtml);
    const hasMaharashtra = /Maharashtra|Kolhapur|Pune/i.test(ichalHtml);
    console.log('\n2. Ichalkaranji Content Quality Check:');
    console.log('    Contains false South Delhi copy:', hasSouthDelhi1 ? 'FAIL (Found South Delhi)' : 'PASS (Clean)');
    console.log('    Contains localized Maharashtra/transit context:', hasMaharashtra ? 'PASS (Found Maharashtra context)' : 'FAIL');

    // 3. Deogarh
    const deogarhRes = await fetch('http://localhost:3000/wedding-dj-in-deogarh-odisha');
    const deogarhHtml = await deogarhRes.text();
    const hasSouthDelhi2 = /South Delhi|Vasant Kunj|Hauz Khas|Aerocity/i.test(deogarhHtml);
    const hasOdisha = /Odisha|Bhubaneswar|Rourkela/i.test(deogarhHtml);
    console.log('\n3. Deogarh Content Quality Check:');
    console.log('    Contains false South Delhi copy:', hasSouthDelhi2 ? 'FAIL (Found South Delhi)' : 'PASS (Clean)');
    console.log('    Contains localized Odisha/transit context:', hasOdisha ? 'PASS (Found Odisha context)' : 'FAIL');
  } catch (err) {
    console.error('Content verification error:', err.message);
  }
}

run();
