import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import ProductModel from '@/models/Product';
import StoreSettingsModel from '@/models/StoreSettings';

const Product = ProductModel as unknown as Model<any>;
const StoreSettings = StoreSettingsModel as unknown as Model<any>;

const imageSchema = z.string().trim().max(2048).refine(
  (value) => (value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')) || /^https:\/\//i.test(value),
  'Imagem deve usar caminho local ou HTTPS.',
);
const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  collection: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  yarn: z.string().trim().max(120).optional(),
  price: z.coerce.number().finite().positive().max(1000000),
  image: imageSchema.optional(),
  description: z.string().trim().max(2000).optional(),
  craftingDays: z.coerce.number().int().min(1).max(365).optional(),
  freeShipping: z.boolean().optional(),
}).strict();
const productEditSchema = productInputSchema.extend({
  id: z.string().regex(/^[a-f0-9]{24}$/i),
});
const productShippingSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i),
  freeShipping: z.boolean(),
}).strict();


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
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const requestBody = await readJsonBody(req, 12 * 1024);
    if (!requestBody.ok) return NextResponse.json({ error: requestBody.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: requestBody.reason === 'too_large' ? 413 : 400 });
    const parsed = productInputSchema.safeParse(requestBody.value);
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos para o produto.' }, { status: 400 });
    const body = parsed.data;
    const name = body.name.toUpperCase();
    const collectionName = body.collection || 'Coleção Ateliê Nº 01';
    const category = body.category || 'Vestido';
    const yarn = body.yarn || '100% Algodão Egípcio';
    const price = body.price;
    const image = body.image || '/images/peca-1.jpeg';
    const description = body.description || 'Peça artesanal exclusiva BYFABIA confeccionada sob encomenda.';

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
      craftingDays: body.craftingDays || defaultDays,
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
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const requestBody = await readJsonBody(req, 12 * 1024);
    if (!requestBody.ok) return NextResponse.json({ error: requestBody.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: requestBody.reason === 'too_large' ? 413 : 400 });
    const parsed = productEditSchema.safeParse(requestBody.value);
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos para edição.' }, { status: 400 });
    const body = parsed.data;
    const id = body.id;
    const name = body.name.toUpperCase();
    const price = body.price;

    await connectDB();

    const updateData: Record<string, any> = {
      name,
      collectionName: body.collection || 'Coleção Ateliê Nº 01',
      category: body.category || 'Vestido',
      yarnComposition: body.yarn || '100% Algodão Egípcio',
      craftingDays: body.craftingDays || 12,
      price,
      freeShippingEligible: body.freeShipping ?? false,
      description: body.description || 'Peça artesanal exclusiva BYFABIA.',
    };

    if (body.image) {
      updateData.images = [body.image];
    }

    const updated: any = await Product.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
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
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await readJsonBody(req, 2 * 1024);
    if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
    const parsed = productShippingSchema.safeParse(body.value);
    if (!parsed.success) return NextResponse.json({ error: 'ID ou opção de frete inválida.' }, { status: 400 });
    const { id, freeShipping } = parsed.data;

    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });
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
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id || !/^[a-f0-9]{24}$/i.test(id)) return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });

    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });
    const updated = await Product.findByIdAndUpdate(id, { $set: { active: false } }, { new: true });
    if (!updated) return NextResponse.json({ error: 'Peça não encontrada.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao remover peça' }, { status: 500 });
  }
}