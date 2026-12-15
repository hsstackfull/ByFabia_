import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getSession } from '@/lib/auth';
import User from '@/models/User';

const UserModel = User as any;

function text(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function stringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean);
}

async function authenticatedEmail(): Promise<string | null> {
  const session = await getSession();
  return session?.email?.toLowerCase() ?? null;
}

export async function GET() {
  try {
    const email = await authenticatedEmail();
    if (!email) {
      return NextResponse.json({ error: 'Sessão inválida. Faça login novamente.' }, { status: 401 });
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
  } catch {
    return NextResponse.json({ error: 'Erro ao carregar perfil.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const email = await authenticatedEmail();
    if (!email) {
      return NextResponse.json({ error: 'Sessão inválida. Faça login novamente.' }, { status: 401 });
    }

    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const name = text(body.name, 120);
    if (name.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    }

    const favoriteYarns = stringList(body.preferences?.favoriteYarns, 20, 60);
    const favoriteColors = stringList(body.preferences?.favoriteColors, 20, 40);

    const measurements = {
      bust: text(body.measurements?.bust, 10),
      waist: text(body.measurements?.waist, 10),
      hips: text(body.measurements?.hips, 10),
    };

    const address = {
      cep: text(body.address?.cep, 9),
      street: text(body.address?.street, 120),
      number: text(body.address?.number, 20),
      complement: text(body.address?.complement, 80),
      neighborhood: text(body.address?.neighborhood, 80),
      city: text(body.address?.city, 80),
      state: text(body.address?.state, 2).toUpperCase(),
    };

    const phone = text(body.phone, 24);
    const cpf = text(body.cpf, 14);
    const notes = text(body.notes, 1000);

    await connectDB();
    const updated: any = await UserModel.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          phone,
          cpf,
          notes,
          address,
          measurements,
          'preferences.favoriteYarns': favoriteYarns,
          'preferences.favoriteColors': favoriteColors,
          'preferences.savedMeasurements': measurements,
        },
      },
      { new: true, upsert: true, strict: false }
    ).lean();

    return NextResponse.json({
      ok: true,
      profile: {
        email: updated?.email || email,
        name: updated?.name || name,
        phone: updated?.phone || phone,
        cpf: updated?.cpf || cpf,
        notes: updated?.notes || notes,
        address: updated?.address || address,
        measurements: updated?.measurements || measurements,
        preferences: {
          favoriteYarns: updated?.preferences?.favoriteYarns ?? favoriteYarns,
          favoriteColors: updated?.preferences?.favoriteColors ?? favoriteColors,
        },
      },
    });
  } catch {
    return NextResponse.json({ error: 'Erro ao salvar perfil.' }, { status: 500 });
  }
}
