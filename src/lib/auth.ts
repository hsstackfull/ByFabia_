import { SignJWT } from 'jose';
import { cookies } from 'next/headers';
import {
  getSessionSigningKey,
  SESSION_AUDIENCE,
  SESSION_ISSUER,
  verifySessionToken,
  type SessionPayload,
} from './session-token';

export type { SessionPayload } from './session-token';

export async function createSession(payload: SessionPayload) {
  if (
    !payload.userId?.trim() ||
    !payload.email?.trim() ||
    (payload.role !== 'admin' && payload.role !== 'customer')
  ) {
    throw new Error('Dados de sessão inválidos.');
  }

  const token = await new SignJWT({
    userId: payload.userId,
    email: payload.email.toLowerCase(),
    role: payload.role,
    ...(payload.name ? { name: payload.name.slice(0, 120) } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSessionSigningKey());

  const cookieStore = await cookies();
  cookieStore.set('byfabia_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('byfabia_session')?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete('byfabia_session');
}
