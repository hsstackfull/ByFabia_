import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import type { Model } from 'mongoose';
import { createSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;

function getBaseUrl(req: Request) {
  // Keep the OAuth state cookie and callback on the exact host that started the flow.
  // This avoids state mismatches between Vercel's per-deployment and branch aliases.
  return new URL(req.url).origin;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieStore = await cookies();
  const savedState = cookieStore.get('byfabia_oauth_state')?.value;
  const requestedNext = cookieStore.get('byfabia_oauth_next')?.value || '';
  const lgpdConsent = cookieStore.get('byfabia_lgpd_consent')?.value;

  cookieStore.delete('byfabia_lgpd_consent');
  cookieStore.delete('byfabia_oauth_state');
  cookieStore.delete('byfabia_oauth_next');

  if (lgpdConsent !== 'accepted') return NextResponse.redirect(new URL('/login?error=lgpd_consent_required', req.url));
  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL('/login?error=invalid_oauth_state', req.url));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', req.url));
  }

  try {
    const baseUrl = getBaseUrl(req);
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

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
      // Log only Google's structured error fields. Never log authorization codes,
      // client secrets, access tokens, refresh tokens, or the full request body.
      let googleError: { error?: string; error_description?: string } = {};
      try {
        googleError = await tokenRes.json();
      } catch {
        googleError = {};
      }
      console.error('[GOOGLE OAUTH TOKEN EXCHANGE]', {
        status: tokenRes.status,
        error: googleError.error || 'unknown_error',
        description: googleError.error_description || 'No description returned',
        redirectUri,
      });
      return NextResponse.redirect(new URL('/login?error=google_token_failed', req.url));
    }

    const tokenData = await tokenRes.json();
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL('/login?error=google_userinfo_failed', req.url));
    }

    const profile = await userInfoRes.json();
    const email = String(profile.email || '').toLowerCase().trim();
    if (!email || profile.verified_email !== true) {
      return NextResponse.redirect(new URL('/login?error=google_email_missing', req.url));
    }

    const adminEmails = (process.env.ADMIN_EMAIL || '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
    const isAdmin = adminEmails.includes(email);
    const displayName =
      String(profile.name || '').trim() || (isAdmin ? 'Fabia Admin' : email.split('@')[0]);

    if (!process.env.MONGODB_URI) {
      return NextResponse.redirect(new URL('/login?error=google_auth_error', req.url));
    }

    await connectDB();
    const dbUser = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: displayName,
          email,
          role: isAdmin ? 'admin' : 'customer',
          authProvider: 'google',
          'lgpdConsent.accepted': true,
          'lgpdConsent.acceptedAt': new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).exec();
    if (!dbUser?._id) throw new Error('Não foi possível persistir o usuário Google.');

    await createSession({
      userId: String(dbUser._id),
      email,
      role: isAdmin ? 'admin' : 'customer',
      name: displayName,
    });

    const destination = isAdmin ? '/admin' : (requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/perfil');
    return NextResponse.redirect(new URL(destination, req.url));
  } catch (err) {
    console.error('[GOOGLE AUTH BYFABIA] Erro no callback:', err);
    return NextResponse.redirect(new URL('/login?error=google_auth_error', req.url));
  }
}