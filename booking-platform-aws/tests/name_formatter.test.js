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
    assert.strictEqual(
      getCanonicalArtistSlug({ public_slug: 'abhi-k9x2', slug: 'abh-live', public_alias: 'Abhi [MGV-K9X2]', name: 'Abhishek Verma' }),
      'abhi-k9x2'
    );
    const cleanBio = sanitizePublicBio('Call +91 9876543210 or email test@example.com IG: @myhandle');
    assert.ok(!cleanBio.includes('9876543210'));
    assert.ok(!cleanBio.includes('test@example.com'));
    assert.ok(!cleanBio.includes('@myhandle'));
  });

  it('generates collision-proof unique public_slug & public_code tuples and preserves paired display aliases without leaking surnames', async () => {
    const {
      buildArtistIdentityPayload,
      formatArtistDisplayName: fmt,
      sanitizeStageTokens,
    } = await import('../app/utils/nameFormatter.js');
    const { SAFE_PUBLIC_ARTIST_COLUMNS_V3, sanitizePublicArtistRow } = await import('../app/utils/publicArtistQuery.js');

    // Never expose surnames/legal full names
    const tokens = sanitizeStageTokens('', 'Abhishek Sharma');
    assert.strictEqual(tokens.slugPrefix, 'abhishek');
    assert.strictEqual(tokens.displayLabel, 'Abhishek');
    assert.ok(!tokens.slugPrefix.includes('sharma'));
    assert.ok(!tokens.displayLabel.toLowerCase().includes('sharma'));

    // Two distinct artists with the exact same name get unique slugs & codes
    const first = buildArtistIdentityPayload({ stageName: 'Abhi', name: 'Abhishek Verma' });
    const second = buildArtistIdentityPayload({ stageName: 'Abhi', name: 'Abhi Kapoor' });
    assert.match(first.public_slug, /^abhi-[a-z0-9]{4}$/);
    assert.match(first.public_code, /^MGV-[A-Z0-9]{4}$/);
    assert.match(second.public_slug, /^abhi-[a-z0-9]{4}$/);
    assert.match(second.public_code, /^MGV-[A-Z0-9]{4}$/);
    assert.notStrictEqual(first.public_slug, second.public_slug);
    assert.notStrictEqual(first.public_code, second.public_code);
    assert.ok(!first.public_alias.toLowerCase().includes('verma'));
    assert.ok(!second.public_alias.toLowerCase().includes('kapoor'));

    // Preserves paired format (Abhi [MGV-K9X2] and Abhi • DJ-409) through formatArtistDisplayName
    assert.strictEqual(fmt('Abhi [MGV-K9X2]'), 'Abhi [MGV-K9X2]');
    assert.strictEqual(fmt('Abhi • DJ-409'), 'Abhi • DJ-409');
    assert.strictEqual(
      fmt({ public_alias: 'Abhi Sharma [MGV-K9X2]', public_code: 'MGV-K9X2' }),
      'Abhi [MGV-K9X2]'
    );

    // Public projection never requests `name` or PII and propagates `public_slug` & `public_code`
    assert.ok(SAFE_PUBLIC_ARTIST_COLUMNS_V3.includes('public_slug'));
    assert.ok(SAFE_PUBLIC_ARTIST_COLUMNS_V3.includes('public_code'));
    assert.ok(!/\bname\b/.test(SAFE_PUBLIC_ARTIST_COLUMNS_V3));

    const safeRow = sanitizePublicArtistRow({
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Secret Legal Name',
      public_slug: 'abhi-k9x2',
      public_code: 'MGV-K9X2',
      public_alias: 'Abhi [MGV-K9X2]',
      slug: 'abh-live',
      category: 'DJ',
      city: 'Delhi',
    });
    assert.strictEqual(safeRow.public_slug, 'abhi-k9x2');
    assert.strictEqual(safeRow.slug, 'abhi-k9x2');
    assert.strictEqual(safeRow.public_code, 'MGV-K9X2');
    assert.strictEqual(safeRow.public_alias, 'Abhi [MGV-K9X2]');
    assert.strictEqual(safeRow.name, undefined);
  });
});
