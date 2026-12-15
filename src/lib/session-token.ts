import { jwtVerify } from 'jose';

export interface SessionPayload {
  userId: string;
  email: string;
  role: 'admin' | 'customer';
  name?: string;
}

const ISSUER = 'byfabia';
const AUDIENCE = 'byfabia-store';

function getKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error('JWT_SECRET ausente ou fraco: configure um segredo com pelo menos 32 bytes.');
  }
  return new TextEncoder().encode(secret);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getKey(), {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    if (
      typeof payload.userId !== 'string' ||
      !payload.userId.trim() ||
      typeof payload.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) ||
      (payload.role !== 'admin' && payload.role !== 'customer')
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      email: payload.email.toLowerCase(),
      role: payload.role,
      ...(typeof payload.name === 'string' ? { name: payload.name.slice(0, 120) } : {}),
    };
  } catch {
    return null;
  }
}

export function getSessionSigningKey(): Uint8Array {
  return getKey();
}

export const SESSION_ISSUER = ISSUER;
export const SESSION_AUDIENCE = AUDIENCE;
