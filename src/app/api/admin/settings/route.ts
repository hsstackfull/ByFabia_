import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { getSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import StoreSettingsModel from '@/models/StoreSettings';

const StoreSettings = StoreSettingsModel as unknown as Model<any>;

async function ensureAdmin() {
  const session = await getSession();
  return Boolean(session && session.role === 'admin');
}

export async function PUT(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updateFields: Record<string, any> = {};

    if (typeof body.freeShippingMin === 'number') {
      updateFields.freeShippingMin = Math.max(0, body.freeShippingMin);
    }
    if (typeof body.defaultCraftingDays === 'number') {
      updateFields.defaultCraftingDays = Math.max(1, body.defaultCraftingDays);
    }
    if (Array.isArray(body.collections)) {
      updateFields.collections = body.collections
        .map((c: any) => String(c).trim())
        .filter(Boolean);
    }
    if (Array.isArray(body.categories)) {
      updateFields.categories = body.categories
        .map((c: any) => String(c).trim())
        .filter(Boolean);
    }
    if (body.markSynced) {
      updateFields.lastMercadoLivreSync = new Date();
    }

    await connectDB();
    const updated: any = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: { key: 'default', ...updateFields } },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      ok: true,
      settings: {
        freeShippingMin: Number(updated?.freeShippingMin ?? 2500),
        defaultCraftingDays: Number(updated?.defaultCraftingDays ?? 14),
        collections: updated?.collections || [],
        categories: updated?.categories || [],
        lastMercadoLivreSync: updated?.lastMercadoLivreSync || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao salvar configurações' }, { status: 500 });
  }
}