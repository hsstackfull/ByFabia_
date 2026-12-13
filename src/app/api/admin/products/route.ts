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

function formatProduct(doc: any) {
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    collection: doc.collectionName || 'Coleção Ateliê Nº 01',
    category: doc.category || 'Vestido',
    yarn: doc.yarnComposition || '100% Algodão Egípcio',
    craftingDays: Number(doc.craftingDays || 12),
    price: Number(doc.price || 0),
    freeShipping: Boolean(doc.freeShippingEligible),
    colors: Array.isArray(doc.colors) && doc.colors.length ? doc.colors : ['Cru Natural', 'Preto Profundo'],
    sizes: Array.isArray(doc.sizes) && doc.sizes.length ? doc.sizes : ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
    description: doc.description || 'Peça artesanal exclusiva BYFABIA.',
    careGuide: [doc.careInstructions || 'Lavar à mão com sabão neutro.'],
    image: Array.isArray(doc.images) && doc.images[0] ? doc.images[0] : '/images/peca-1.jpeg',
  };
}

export async function POST(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().toUpperCase();
    const collectionName = String(body.collection || 'Coleção Ateliê Nº 01').trim();
    const category = String(body.category || 'Vestido').trim();
    const yarn = String(body.yarn || '100% Algodão Egípcio').trim();
    const price = Number(body.price);
    const image = String(body.image || '/images/peca-1.jpeg').trim();
    const description = String(body.description || 'Peça artesanal exclusiva BYFABIA confeccionada sob encomenda.').trim();

    if (!name || !price || price <= 0) {
      return NextResponse.json({ error: 'Informe nome e preço válido.' }, { status: 400 });
    }

    await connectDB();
    const settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
    const minFree = Number(settings?.freeShippingMin ?? 2500);
    const defaultDays = Number(settings?.defaultCraftingDays ?? 14);
    const freeShipping =
      typeof body.freeShipping === 'boolean' ? body.freeShipping : price >= minFree;

    const baseSlug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');

    const created: any = await Product.create({
      slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
      name,
      collectionName,
      category,
      yarnComposition: yarn,
      craftingDays: Number(body.craftingDays) || defaultDays,
      price,
      freeShippingEligible: freeShipping,
      images: [image],
      colors: ['Cru Natural', 'Preto Profundo'],
      sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
      description,
      active: true,
    });

    return NextResponse.json({ product: formatProduct(created) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao criar peça' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    const name = String(body.name || '').trim().toUpperCase();
    const price = Number(body.price);

    if (!id || !name || !price || price <= 0) {
      return NextResponse.json({ error: 'Dados inválidos para edição.' }, { status: 400 });
    }

    await connectDB();

    const updateData: Record<string, any> = {
      name,
      collectionName: String(body.collection || 'Coleção Ateliê Nº 01').trim(),
      category: String(body.category || 'Vestido').trim(),
      yarnComposition: String(body.yarn || '100% Algodão Egípcio').trim(),
      craftingDays: Math.max(1, Number(body.craftingDays) || 12),
      price,
      freeShippingEligible: Boolean(body.freeShipping),
      description: String(body.description || 'Peça artesanal exclusiva BYFABIA.').trim(),
    };

    if (body.image && String(body.image).trim()) {
      updateData.images = [String(body.image).trim()];
    }

    const updated: any = await Product.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Peça não encontrada.' }, { status: 404 });
    }

    return NextResponse.json({ product: formatProduct(updated) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao editar peça' }, { status: 500 });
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