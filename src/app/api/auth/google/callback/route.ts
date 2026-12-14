import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import type { Model } from 'mongoose';
import { createSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';

const User = UserModel as unknown as Model<any>;

function getBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) throw new Error('NEXT_PUBLIC_APP_URL não configurada.');
  const parsed = new URL(configured);
  if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_APP_URL deve usar HTTPS em produção.');
  }
  return parsed.origin;
}

function configuredAdminEmails(): string[] {
  return (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = cookies().get('byfabia_oauth_state')?.value;
  cookies().delete('byfabia_oauth_state');

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL('/login?error=invalid_oauth_state', req.url));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret || !process.env.MONGODB_URI) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', req.url));
  }

  try {
    const redirectUri = `${getBaseUrl()}/api/auth/google/callback`;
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
      cache: 'no-store',
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/login?error=google_token_failed', req.url));
    }

    const tokenData = await tokenRes.json();
    if (typeof tokenData.access_token !== 'string') {
      return NextResponse.redirect(new URL('/login?error=google_token_failed', req.url));
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: 'no-store',
    });
    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL('/login?error=google_userinfo_failed', req.url));
    }

    const profile = await userInfoRes.json();
    const email = String(profile.email || '').toLowerCase().trim();
    if (!email || profile.verified_email !== true || !profile.id) {
      return NextResponse.redirect(new URL('/login?error=google_email_unverified', req.url));
    }

    await connectDB();
    const adminEmails = configuredAdminEmails();
    const existing = await User.findOne({ email });
    const isAdmin = adminEmails.includes(email) || existing?.role === 'admin';
    const displayName = String(profile.name || '').trim().slice(0, 120) || email.split('@')[0];

    const user = await User.findOneAndUpdate(
      { email },
      isAdmin
        ? {
            $set: { name: displayName, email, authProvider: 'google', role: 'admin' },
            $setOnInsert: {},
          }
        : {
            $set: { name: displayName, email, authProvider: 'google' },
            $setOnInsert: { role: 'customer' },
          },
      { upsert: true, new: true, runValidators: true }
    );

    if (!user?._id) throw new Error('Não foi possível persistir o usuário.');

    await createSession({
      userId: String(user._id),
      email,
      role: isAdmin ? 'admin' : 'customer',
      name: displayName,
    });

    return NextResponse.redirect(new URL(isAdmin ? '/admin' : '/perfil', req.url));
  } catch {
    return NextResponse.redirect(new URL('/login?error=google_auth_error', req.url));
  }
}
