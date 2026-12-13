import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

const UserModel = User as any;

function extractEmailFromTokenString(raw: string): string | null {
  if (!raw) return null;
  const trimmed = decodeURIComponent(raw).trim();

  if (trimmed.includes('@') && !trimmed.startsWith('{') && !trimmed.includes('.')) {
    return trimmed.toLowerCase();
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed?.email) return String(parsed.email).toLowerCase().trim();
    if (parsed?.user?.email) return String(parsed.user.email).toLowerCase().trim();
  } catch {}

  const parts = trimmed.split('.');
  const candidates = parts.length === 3 ? [parts[1]] : [trimmed];

  for (const part of candidates) {
    try {
      const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
      const decoded = JSON.parse(Buffer.from(padded, 'base64').toString('utf-8'));
      if (decoded?.email) return String(decoded.email).toLowerCase().trim();
      if (decoded?.user?.email) return String(decoded.user.email).toLowerCase().trim();
    } catch {}
  }

  return null;
}

async function getAuthenticatedEmail(): Promise<string | null> {
  const cookieStore = cookies();
  const preferredNames = ['byfabia_session', 'session', 'auth_session', 'user_session', 'token', 'auth_token'];

  for (const name of preferredNames) {
    const val = cookieStore.get(name)?.value;
    const email = val ? extractEmailFromTokenString(val) : null;
    if (email) return email;
  }

  for (const c of cookieStore.getAll()) {
    const email = extractEmailFromTokenString(c.value);
    if (email) return email;
  }

  return null;
}

export async function GET() {
  try {
    const email = await getAuthenticatedEmail();
    if (!email) {
      return NextResponse.json({ error: 'Sessão não encontrada. Faça login novamente.' }, { status: 401 });
    }

    await connectDB();
    const user: any = await UserModel.findOne({ email }).lean();

    return NextResponse.json({
      profile: {
        email,
        name: user?.name || '',
        phone: user?.phone || '',
        cpf: user?.cpf || '',
        notes: user?.notes || '',
        address: {
          cep: user?.address?.cep || '',
          street: user?.address?.street || '',
          number: user?.address?.number || '',
          complement: user?.address?.complement || '',
          neighborhood: user?.address?.neighborhood || '',
          city: user?.address?.city || '',
          state: user?.address?.state || '',
        },
        measurements: {
          bust: user?.measurements?.bust || user?.preferences?.savedMeasurements?.bust || '88',
          waist: user?.measurements?.waist || user?.preferences?.savedMeasurements?.waist || '68',
          hips: user?.measurements?.hips || user?.preferences?.savedMeasurements?.hips || '96',
        },
        preferences: {
          favoriteYarns: Array.isArray(user?.preferences?.favoriteYarns)
            ? user.preferences.favoriteYarns
            : ['Algodão Egípcio', 'Seda Pura'],
          favoriteColors: Array.isArray(user?.preferences?.favoriteColors)
            ? user.preferences.favoriteColors
            : ['Cru Natural', 'Preto Obsidiana'],
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao carregar perfil' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const email = await getAuthenticatedEmail();
    if (!email) {
      return NextResponse.json({ error: 'Sessão não encontrada. Faça login novamente.' }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name || '').trim();
    if (name.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    }

    const favoriteYarns = Array.isArray(body.preferences?.favoriteYarns)
      ? body.preferences.favoriteYarns.map((y: any) => String(y))
      : [];
    const favoriteColors = Array.isArray(body.preferences?.favoriteColors)
      ? body.preferences.favoriteColors.map((c: any) => String(c))
      : [];

    const measurements = {
      bust: String(body.measurements?.bust ?? '').trim(),
      waist: String(body.measurements?.waist ?? '').trim(),
      hips: String(body.measurements?.hips ?? '').trim(),
    };

    const address = {
      cep: String(body.address?.cep ?? '').trim(),
      street: String(body.address?.street ?? '').trim(),
      number: String(body.address?.number ?? '').trim(),
      complement: String(body.address?.complement ?? '').trim(),
      neighborhood: String(body.address?.neighborhood ?? '').trim(),
      city: String(body.address?.city ?? '').trim(),
      state: String(body.address?.state ?? '').trim().toUpperCase(),
    };

    await connectDB();

    const updated: any = await UserModel.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          name,
          phone: String(body.phone ?? '').trim(),
          cpf: String(body.cpf ?? '').trim(),
          notes: String(body.notes ?? '').trim(),
          address,
          measurements,
          'preferences.favoriteYarns': favoriteYarns,
          'preferences.favoriteColors': favoriteColors,
          'preferences.savedMeasurements': measurements,
        },
      },
      { new: true, upsert: true, strict: false }
    ).lean();

    const response = NextResponse.json({
      ok: true,
      profile: {
        email: updated?.email || email,
        name: updated?.name || name,
        phone: updated?.phone || '',
        cpf: updated?.cpf || '',
        notes: updated?.notes || '',
        address: updated?.address || address,
        measurements: updated?.measurements || measurements,
        preferences: {
          favoriteYarns: updated?.preferences?.favoriteYarns ?? favoriteYarns,
          favoriteColors: updated?.preferences?.favoriteColors ?? favoriteColors,
        },
      },
    });

    const cookieStore = cookies();
    const existingRaw = cookieStore.get('byfabia_session')?.value;
    if (existingRaw) {
      try {
        const sessionObj = JSON.parse(existingRaw);
        sessionObj.name = name;
        response.cookies.set('byfabia_session', JSON.stringify(sessionObj), {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 30,
        });
      } catch {}
    }

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao salvar perfil' }, { status: 500 });
  }
}