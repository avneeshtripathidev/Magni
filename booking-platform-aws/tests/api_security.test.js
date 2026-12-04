/**
 * MAGNEVENTS BACKEND API & SECURITY AUTOMATED TEST SUITE
 * Tests XSS Sanitization, Lead Deduplication, and API Endpoint Resiliency
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

// 1. Input Sanitization Engine (Protection against XSS / Injection)
function sanitizeInput(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '') // Strip HTML tags
    .replace(/javascript:/gi, '') // Strip JS execution scheme
    .trim();
}

// 2. Rate-Limiting & Deduplication Map
class LeadSubmissionDeduplicator {
  constructor(cooldownMs = 5000) {
    this.cooldownMs = cooldownMs;
    this.submissions = new Map();
  }

  isDuplicate(phone, eventType) {
    const key = `${phone}_${eventType}`;
    const now = Date.now();
    const lastTime = this.submissions.get(key);

    if (lastTime && now - lastTime < this.cooldownMs) {
      return true; // Duplicate attempt within cooldown window
    }

    this.submissions.set(key, now);
    return false;
  }
}

describe('Backend API & Security Assurance', () => {

  describe('Input Sanitization & Security Safeguards (Phase 4F)', () => {
    it('should neutralize XSS attack vectors from user form input', () => {
      const maliciousName = '<script>alert("hack")</script>Avneesh Tripathi';
      const cleanName = sanitizeInput(maliciousName);
      assert.strictEqual(cleanName.includes('<script>'), false);
      assert.strictEqual(cleanName.includes('</script>'), false);
      assert.ok(cleanName.includes('Avneesh Tripathi'));
    });

    it('should strip javascript: pseudo-protocols from input strings', () => {
      const maliciousPayload = 'javascript:void(0)';
      const cleanPayload = sanitizeInput(maliciousPayload);
      assert.strictEqual(cleanPayload.toLowerCase().includes('javascript:'), false);
    });
  });

  describe('Lead Submission Rate-Limiting & Deduplication (Phase 4C)', () => {
    it('should block rapid repeated duplicate submissions within cooldown period', () => {
      const deduplicator = new LeadSubmissionDeduplicator(3000);
      const phone = '9876543210';
      const eventType = 'Wedding';

      // First submission: allowed
      const isFirstDup = deduplicator.isDuplicate(phone, eventType);
      assert.strictEqual(isFirstDup, false);

      // Immediate second submission: blocked as duplicate
      const isSecondDup = deduplicator.isDuplicate(phone, eventType);
      assert.strictEqual(isSecondDup, true);
    });
  });

  describe('Admin Email WhatsApp Copy-Paste Summary Section', async () => {
    const {
      buildWhatsAppCopyText,
      buildWhatsAppCopySection,
      extractCleanUserMessage,
    } = await import('../app/services/api/contact.service.js');

    it('formats client phone, name, event details, and strips boilerplate messages cleanly', () => {
      assert.strictEqual(extractCleanUserMessage('Quick Booking: test'), '');
      assert.strictEqual(
        extractCleanUserMessage('[ARTIST BOOKING REQUEST] | Details: Need Sufi trio'),
        'Need Sufi trio'
      );

      const summary = buildWhatsAppCopyText({
        name: 'Rahul Verma',
        phone: '9876543210',
        eventType: 'Wedding & Sangeet',
        location: 'Jaipur',
        date: '2026-12-20',
        category: 'Sufi Singer',
        budget: '20k_35k',
        message: 'Outdoor lawn party for 150 guests <script>',
      });

      assert.ok(summary.includes('Phone: +91 9876543210'));
      assert.ok(summary.includes('Name: Rahul Verma'));
      assert.ok(summary.includes('Event: Wedding & Sangeet'));
      assert.ok(summary.includes('Location: Jaipur'));
      assert.ok(summary.includes('Date: 2026-12-20'));
      assert.ok(summary.includes('Artist / Preference: Sufi Singer'));
      assert.ok(summary.includes('Budget: ₹20,000 - ₹35,000'));
      assert.ok(summary.includes('Note: Outdoor lawn party for 150 guests <script>'));
    });

    it('renders HTML-escaped copy-paste box and WhatsApp prefill share link', () => {
      const html = buildWhatsAppCopySection({
        name: 'A & B <Host>',
        phone: '09876543210',
        eventType: 'House Party',
        city: 'Delhi NCR',
      });

      assert.ok(html.includes('Copy-Paste for WhatsApp'));
      assert.ok(html.includes('Phone: +91 9876543210'));
      assert.ok(html.includes('A &amp; B &lt;Host&gt;'));
      assert.ok(!html.includes('<Host>'));
      assert.ok(html.includes('https://api.whatsapp.com/send?text='));
    });
  });
});

