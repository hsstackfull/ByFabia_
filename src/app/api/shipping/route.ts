import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import StoreSettingsModel from '@/models/StoreSettings';

const StoreSettings = StoreSettingsModel as unknown as Model<any>;

const shippingSchema = z.object({
  cep: z.string().regex(/^\\d{5}-?\\d{3}$/),
  subtotal: z.number().finite().min(0).max(10000000),
  hasFreeShippingItem: z.boolean().optional().default(false),
}).strict();

export async function POST(req: Request) {
  try {
    const { cep, subtotal, hasFreeShippingItem } = await req.json();
    const cleanCep = String(cep || '').replace(/\D/g, '');

    if (cleanCep.length !== 8) {
      return NextResponse.json({ error: 'CEP inválido. Informe 8 dígitos.' }, { status: 400 });
    }

    let threshold = 2500;
    try {
      const conn = await connectDB();
      if (conn) {
        const settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
        if (typeof settings?.freeShippingMin === 'number') {
          threshold = settings.freeShippingMin;
        }
      }
    } catch {}

    const qualifiesForFree = subtotal >= threshold || Boolean(hasFreeShippingItem);
    const remainingForFree = Math.max(0, threshold - subtotal);

    const isSoutheast = ['0', '1', '2', '3'].includes(cleanCep[0]);
    const standardCost = isSoutheast ? 48 : 85;
    const estimatedDays = isSoutheast ? 3 : 7;

    return NextResponse.json({
      cep: cleanCep,
      isFreeShipping: qualifiesForFree,
      shippingCost: qualifiesForFree ? 0 : standardCost,
      remainingForFree,
      threshold,
      estimatedDeliveryDays: estimatedDays,
      carrier: 'Mercado Envios / Entrega Segurada Ateliê',
    });
  } catch {
    return NextResponse.json({ error: 'Erro ao calcular frete.' }, { status: 500 });
  }
}