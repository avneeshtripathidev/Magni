import crypto from 'crypto';

export const SEO_ADMIN_COOKIE_NAME = 'mgv_seo_admin_session';
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const LOGIN_FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 6;

const requestBuckets = new Map();
const loginFailureBuckets = new Map();

function getSigningSecret() {
  return (
    process.env.SEO_ADMIN_SECRET ||
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  );
}

function getAcceptedSecrets() {
  const candidates = [
    process.env.SEO_ADMIN_PASSWORD,
    process.env.SEO_ADMIN_SECRET,
    process.env.CRON_SECRET,
  ]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  return [...new Set(candidates)];
}

function sha256Buffer(value) {
  return crypto.createHash('sha256').update(String(value || ''), 'utf8').digest();
}

export function safeEqualSecret(a, b) {
  if (!a || !b) return false;
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function verifySubmittedSecret(submittedSecret) {
  const cleaned = typeof submittedSecret === 'string' ? submittedSecret.trim() : '';
  if (!cleaned) return false;
  const accepted = getAcceptedSecrets();
  if (accepted.length === 0) return false;
  return accepted.some((candidate) => safeEqualSecret(cleaned, candidate));
}

export function createAdminSessionToken(subject = 'seo-admin') {
  const signingSecret = getSigningSecret();
  if (!signingSecret) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    sub: subject,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', signingSecret)
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const signingSecret = getSigningSecret();
  if (!signingSecret) return null;

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', signingSecret)
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  if (!safeEqualSecret(signature, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader, name) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return '';
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

export function authenticateSeoAdminRequest(req) {
  if (!req) return { authenticated: false, method: null, error: 'Missing request' };

  const headers = req.headers;
  const authHeader = headers?.get ? headers.get('authorization') : headers?.authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (verifySubmittedSecret(token)) {
      return { authenticated: true, method: 'bearer', subject: 'api-operator' };
    }
    const jwtSession = verifyAdminSessionToken(token);
    if (jwtSession) {
      return { authenticated: true, method: 'session-bearer', subject: jwtSession.sub };
    }
  }

  let cookieValue = '';
  if (req.cookies?.get) {
    cookieValue = req.cookies.get(SEO_ADMIN_COOKIE_NAME)?.value || '';
  } else {
    const cookieHeader = headers?.get ? headers.get('cookie') : headers?.cookie;
    cookieValue = parseCookieHeader(cookieHeader, SEO_ADMIN_COOKIE_NAME);
  }

  const session = verifyAdminSessionToken(cookieValue);
  if (session) {
    return { authenticated: true, method: 'cookie', subject: session.sub };
  }

  return { authenticated: false, method: null, error: 'Unauthorized' };
}

export function getClientIpFromRequest(req) {
  const headers = req?.headers;
  const xff = headers?.get ? headers.get('x-forwarded-for') : headers?.['x-forwarded-for'];
  if (xff && typeof xff === 'string') {
    return xff.split(',')[0].trim();
  }
  const xri = headers?.get ? headers.get('x-real-ip') : headers?.['x-real-ip'];
  return (xri && typeof xri === 'string' ? xri.trim() : '') || '127.0.0.1';
}

export function checkManagementRateLimit(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const existing = requestBuckets.get(key) || [];
  const recent = existing.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestBuckets.set(key, recent);
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  recent.push(now);
  requestBuckets.set(key, recent);
  return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - recent.length, retryAfterSec: 0 };
}

export function checkLoginFailureLimit(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const existing = (loginFailureBuckets.get(key) || []).filter((ts) => now - ts < LOGIN_FAIL_WINDOW_MS);
  loginFailureBuckets.set(key, existing);
  return existing.length < MAX_LOGIN_FAILURES;
}

export function recordLoginFailure(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const existing = (loginFailureBuckets.get(key) || []).filter((ts) => now - ts < LOGIN_FAIL_WINDOW_MS);
  existing.push(now);
  loginFailureBuckets.set(key, existing);
}

export function clearLoginFailures(ip) {
  loginFailureBuckets.delete(String(ip || 'unknown'));
}

export function buildAdminCookieHeader(token, { clear = false } = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  if (clear || !token) {
    return `${SEO_ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag}`;
  }
  return `${SEO_ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function __resetSeoAdminRateLimitsForTests() {
  requestBuckets.clear();
  loginFailureBuckets.clear();
}
