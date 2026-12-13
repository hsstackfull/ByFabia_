import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { getSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import ProductModel from '@/models/Product';
import StoreSettingsModel from '@/models/StoreSettings';

const Product = ProductModel as unknown as Model<any>;
const StoreSettings = StoreSettingsModel as unknown as Model<any>;

async function ensureAdmin() {
  const session = await getSession();
  return Boolean(session && session.role === 'admin');
}

export async function POST(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().toUpperCase();
    const yarn = String(body.yarn || '100% Algodão Egípcio').trim();
    const price = Number(body.price);
    const image = String(body.image || '/images/peca-1.jpeg').trim();

    if (!name || !price || price <= 0) {
      return NextResponse.json({ error: 'Informe nome e preço válido.' }, { status: 400 });
    }

    await connectDB();
    const settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
    const minFree = Number(settings?.freeShippingMin ?? 2500);
    const defaultDays = Number(settings?.defaultCraftingDays ?? 14);

    const baseSlug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');

    const created: any = await Product.create({
      slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
      name,
      collectionName: 'Coleção Ateliê Nº 01',
      yarnComposition: yarn,
      craftingDays: Number(body.craftingDays) || defaultDays,
      price,
      freeShippingEligible: price >= minFree,
      images: [image],
      colors: ['Cru Natural', 'Preto Profundo'],
      sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
      active: true,
    });

    return NextResponse.json({
      product: {
        id: String(created._id),
        slug: created.slug,
        name: created.name,
        collection: created.collectionName,
        yarn: created.yarnComposition,
        craftingDays: created.craftingDays,
        price: created.price,
        freeShipping: created.freeShippingEligible,
        colors: created.colors,
        sizes: created.sizes,
        description: 'Peça artesanal exclusiva BYFABIA.',
        careGuide: [created.careInstructions],
        image: created.images[0] || '/images/peca-1.jpeg',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao criar peça' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const { id, freeShipping } = await req.json();
    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    await connectDB();
    const updated: any = await Product.findByIdAndUpdate(
      id,
      { $set: { freeShippingEligible: Boolean(freeShipping) } },
      { new: true }
    ).lean();

    if (!updated) return NextResponse.json({ error: 'Peça não encontrada.' }, { status: 404 });
    return NextResponse.json({ ok: true, freeShipping: Boolean(updated.freeShippingEligible) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao atualizar peça' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    await connectDB();
    await Product.findByIdAndUpdate(id, { $set: { active: false } });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao remover peça' }, { status: 500 });
  }
}