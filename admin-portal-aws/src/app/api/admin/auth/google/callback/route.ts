import { NextRequest, NextResponse } from 'next/server';

const OAUTH_STATE_COOKIE = 'magnevents_admin_oauth_state';
const DEFAULT_ALLOWED_EMAILS = [
  'magneventsdotin@gmail.com',
  'avneesh.tripathi.dev@gmail.com',
];

function getAllowedEmails(): Set<string> {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || '';
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(list.length > 0 ? list : DEFAULT_ALLOWED_EMAILS);
}

export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const redirectUri = `${origin}/api/admin/auth/google/callback`;
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const oauthError = request.nextUrl.searchParams.get('error');
  const storedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const failRedirect = (reason: string, email?: string) => {
    const url = new URL('/login', origin);
    url.searchParams.set('error', reason);
    if (email) url.searchParams.set('email', email);
    const res = NextResponse.redirect(url.toString());
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  };

  if (oauthError) {
    return failRedirect(oauthError === 'access_denied' ? 'cancelled' : 'oauth_failed');
  }

  if (!code || !state || !storedState || state !== storedState) {
    return failRedirect('invalid_state');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return failRedirect('config_missing');
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return failRedirect('token_exchange_failed');
    }

    const tokenData = await tokenRes.json();
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return failRedirect('userinfo_failed');
    }

    const userInfo = await userRes.json();
    const email = String(userInfo.email || '').trim().toLowerCase();

    if (!email || !userInfo.email_verified) {
      return failRedirect('email_not_verified', email);
    }

    const allowed = getAllowedEmails();
    if (!allowed.has(email)) {
      return failRedirect('unauthorized_email', email);
    }

    const successUrl = new URL('/login', origin);
    successUrl.searchParams.set('google_auth', 'success');
    successUrl.searchParams.set('email', email);

    const res = NextResponse.redirect(successUrl.toString());
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  } catch (err) {
    console.error('[admin-google-callback] error:', err);
    return failRedirect('oauth_exception');
  }
}
