import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().default(''),
  cpf: z.string().trim().max(14).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  address: z.object({
    cep: z.string().trim().max(9).optional().default(''),
    street: z.string().trim().max(160).optional().default(''),
    number: z.string().trim().max(30).optional().default(''),
    complement: z.string().trim().max(100).optional().default(''),
    neighborhood: z.string().trim().max(100).optional().default(''),
    city: z.string().trim().max(100).optional().default(''),
    state: z.string().trim().max(2).optional().default(''),
  }).optional().default({}),
  measurements: z.object({
    bust: z.string().trim().max(10).optional().default(''),
    waist: z.string().trim().max(10).optional().default(''),
    hips: z.string().trim().max(10).optional().default(''),
  }).optional().default({}),
  preferences: z.object({
    favoriteYarns: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
    favoriteColors: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
  }).optional().default({}),
});

function profileResponse(user: any) {
  return {
    email: user.email,
    name: user.name || '',
    phone: user.phone || '',
    cpf: user.cpf || '',
    notes: user.notes || '',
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
      bust: user.measurements?.bust || user.preferences?.savedMeasurements?.bust || '',
      waist: user.measurements?.waist || user.preferences?.savedMeasurements?.waist || '',
      hips: user.measurements?.hips || user.preferences?.savedMeasurements?.hips || '',
    },
    preferences: {
      favoriteYarns: Array.isArray(user.preferences?.favoriteYarns) ? user.preferences.favoriteYarns : [],
      favoriteColors: Array.isArray(user.preferences?.favoriteColors) ? user.preferences.favoriteColors : [],
    },
  };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Sessão inválida. Faça login novamente.' }, { status: 401 });
    await connectDB();
    const user = await (User as any).findById(session.userId).lean();
    if (!user || String(user.email).toLowerCase() !== session.email) {
      return NextResponse.json({ error: 'Conta não encontrada.' }, { status: 401 });
    }
    return NextResponse.json({ profile: profileResponse(user) });
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar o perfil.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Sessão inválida. Faça login novamente.' }, { status: 401 });

    const body = await readJsonBody(req, 16 * 1024);
    if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
    const parsed = profileSchema.safeParse(body.value);
    if (!parsed.success) return NextResponse.json({ error: 'Dados de perfil inválidos.' }, { status: 400 });

    const data = parsed.data;
    await connectDB();
    const user = await (User as any).findOneAndUpdate(
      { _id: session.userId, email: session.email },
      { $set: {
        name: data.name,
        phone: data.phone,
        cpf: data.cpf,
        notes: data.notes,
        address: { cep: data.address.cep, street: data.address.street, number: data.address.number,
          complement: data.address.complement, neighborhood: data.address.neighborhood,
          city: data.address.city, state: data.address.state.toUpperCase() },
        measurements: data.measurements,
        'preferences.favoriteYarns': data.preferences.favoriteYarns,
        'preferences.favoriteColors': data.preferences.favoriteColors,
        'preferences.savedMeasurements': data.measurements,
      }},
      { new: true, runValidators: true }
    ).lean();

    if (!user) return NextResponse.json({ error: 'Conta não encontrada.' }, { status: 404 });
    return NextResponse.json({ ok: true, profile: profileResponse(user) });
  } catch {
    return NextResponse.json({ error: 'Não foi possível salvar o perfil.' }, { status: 500 });
  }
}
