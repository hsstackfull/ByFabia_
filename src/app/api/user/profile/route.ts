import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

async function getAuthenticatedEmail(): Promise<string | null> {
  const cookieStore = cookies();
  const raw =
    cookieStore.get('byfabia_session')?.value ||
    cookieStore.get('session')?.value ||
    '';

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.email) return String(parsed.email).toLowerCase().trim();
  } catch {
    try {
      const decoded = JSON.parse(Buffer.from(raw, 'base64url').toString('utf-8'));
      if (decoded?.email) return String(decoded.email).toLowerCase().trim();
    } catch {
      if (raw.includes('@')) return raw.toLowerCase().trim();
    }
  }

  return null;
}

export async function GET() {
  try {
    const email = await getAuthenticatedEmail();
    if (!email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    await connectDB();
    const user: any = await User.findOne({ email }).lean();

    if (!user) {
      return NextResponse.json({
        profile: {
          email,
          name: '',
          phone: '',
          cpf: '',
          address: {
            cep: '',
            street: '',
            number: '',
            complement: '',
            neighborhood: '',
            city: '',
            state: '',
          },
          measurements: { bust: '', waist: '', hips: '' },
        },
      });
    }

    return NextResponse.json({
      profile: {
        email: user.email,
        name: user.name || '',
        phone: user.phone || '',
        cpf: user.cpf || '',
        address: {
          cep: user.address?.cep || '',
          street: user.address?.street || '',
          number: user.address?.number || '',
          complement: user.address?.complement || '',
          neighborhood: user.address?.neighborhood || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
        },
        measurements: {
          bust: user.measurements?.bust || '',
          waist: user.measurements?.waist || '',
          hips: user.measurements?.hips || '',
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
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name || '').trim();
    if (name.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    }

    await connectDB();

    const updated: any = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          phone: String(body.phone || '').trim(),
          cpf: String(body.cpf || '').trim(),
          address: {
            cep: String(body.address?.cep || '').trim(),
            street: String(body.address?.street || '').trim(),
            number: String(body.address?.number || '').trim(),
            complement: String(body.address?.complement || '').trim(),
            neighborhood: String(body.address?.neighborhood || '').trim(),
            city: String(body.address?.city || '').trim(),
            state: String(body.address?.state || '').trim().toUpperCase(),
          },
          measurements: {
            bust: String(body.measurements?.bust || '').trim(),
            waist: String(body.measurements?.waist || '').trim(),
            hips: String(body.measurements?.hips || '').trim(),
          },
        },
      },
      { new: true, upsert: true, strict: false }
    ).lean();

    const response = NextResponse.json({
      ok: true,
      profile: updated,
    });

    // Atualiza o cookie de sessão para refletir o novo nome imediatamente no header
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