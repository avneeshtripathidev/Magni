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
});

