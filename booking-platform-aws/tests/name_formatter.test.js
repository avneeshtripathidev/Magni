const { describe, it } = require('node:test');
const assert = require('node:assert');

describe('Artist Display Name & Privacy Protection Tests', async () => {
  const { formatArtistDisplayName, getCanonicalArtistSlug, sanitizePublicBio } = await import('../app/utils/nameFormatter.js');

  it('masks personal names into anonymized [XXX] Live monograms', () => {
    assert.strictEqual(formatArtistDisplayName('VISHALL PANDEY', 'Vishall P. Live'), 'VIS Live');
    assert.strictEqual(formatArtistDisplayName('VISHALL PANDEY', 'Vishall pandey live'), 'VIS Live');
    assert.strictEqual(formatArtistDisplayName('Aman Verma', 'Aman Live'), 'AMAN Live');
    assert.strictEqual(formatArtistDisplayName('VISHALL PANDEY', ''), 'VIS Live');
    assert.strictEqual(formatArtistDisplayName('Sarvesh Gawas', 'Sarvesh Gawas'), 'SAR Live');
    assert.strictEqual(formatArtistDisplayName('Rajvi Jigneshkumar Prajapati', ''), 'RAJ Live');
  });

  it('preserves valid short monogram Live aliases while stripping personal leaks', () => {
    assert.strictEqual(formatArtistDisplayName('Ekyum Singh Sawhney', 'Akum'), 'AKU Live');
    assert.strictEqual(formatArtistDisplayName('Vipul Kumar', 'VIP Live'), 'VIP Live');
    assert.strictEqual(formatArtistDisplayName('Tishnagi Band', 'TN Live'), 'TN Live');
    assert.strictEqual(formatArtistDisplayName('Gaurav', 'H24 Live'), 'H24 Live');
    assert.strictEqual(formatArtistDisplayName('Arman Azmi', 'Azmi Live'), 'AZM Live');
  });

  it('builds canonical slugs without exposing raw PII and strips contact info from bios', () => {
    assert.strictEqual(getCanonicalArtistSlug({ public_alias: 'VIP Live', name: 'Secret Name' }), 'vip-live');
    const cleanBio = sanitizePublicBio('Call +91 9876543210 or email test@example.com IG: @myhandle');
    assert.ok(!cleanBio.includes('9876543210'));
    assert.ok(!cleanBio.includes('test@example.com'));
    assert.ok(!cleanBio.includes('@myhandle'));
  });
});
