import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import StoreSettingsModel from '@/models/StoreSettings';

const StoreSettings = StoreSettingsModel as unknown as Model<any>;

const settingsSchema = z.object({
  freeShippingMin: z.number().finite().min(0).max(10000000).optional(),
  defaultCraftingDays: z.number().int().min(1).max(365).optional(),
  collections: z.array(z.string().trim().min(1).max(120)).max(50).optional(),
  categories: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  markSynced: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'Informe ao menos uma configuração.');

export async function PUT(req: Request) {
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const bodyResult = await readJsonBody(req, 8 * 1024);
    if (!bodyResult.ok) return NextResponse.json({ error: bodyResult.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: bodyResult.reason === 'too_large' ? 413 : 400 });
    const parsed = settingsSchema.safeParse(bodyResult.value);
    if (!parsed.success) return NextResponse.json({ error: 'Configurações inválidas.' }, { status: 400 });
    const body = parsed.data;
    const updateFields: Record<string, unknown> = {};

    if (body.freeShippingMin !== undefined) updateFields.freeShippingMin = body.freeShippingMin;
    if (body.defaultCraftingDays !== undefined) updateFields.defaultCraftingDays = body.defaultCraftingDays;
    if (body.collections !== undefined) updateFields.collections = body.collections;
    if (body.categories !== undefined) updateFields.categories = body.categories;
    if (body.markSynced === true) updateFields.lastMercadoLivreSync = new Date();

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