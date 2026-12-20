import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';

function getBaseUrl(req: Request) {
  // Keep the OAuth state cookie and callback on the exact host that started the flow.
  // This avoids state mismatches between Vercel's per-deployment and branch aliases.
  return new URL(req.url).origin;
}

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', req.url));
  }

  const query = new URL(req.url).searchParams;
  if (query.get('lgpdAccepted') !== 'true') return NextResponse.redirect(new URL('/login?error=lgpd_consent_required', req.url));
  const state = crypto.randomBytes(16).toString('hex');
  const requestedNext = new URL(req.url).searchParams.get('next') || '';
  const safeNext = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '';
  const cookieStore = await cookies();
  cookieStore.set('byfabia_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  });

  cookieStore.set('byfabia_lgpd_consent', 'accepted', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 600 });
  cookieStore.set('byfabia_oauth_next', safeNext, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 10 });

  const baseUrl = getBaseUrl(req);
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  return NextResponse.redirect(authUrl.toString());
}