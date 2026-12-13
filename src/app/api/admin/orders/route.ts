import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { getSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import OrderModel from '@/models/Order';

const Order = OrderModel as unknown as Model<any>;

async function ensureAdmin() {
  const session = await getSession();
  return Boolean(session && session.role === 'admin');
}

export async function PATCH(req: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, stage, nfe, trackingCode } = body;
    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    const updateFields: Record<string, any> = {};
    if (stage) updateFields.productionStage = stage;
    if (nfe) {
      updateFields['invoice.status'] = nfe === 'EMITIDA' ? 'EMITIDA' : 'AGUARDANDO_PAGAMENTO';
    }
    if (typeof trackingCode === 'string') {
      updateFields['shipping.mercadoLivreShipmentId'] = trackingCode.trim().toUpperCase();
    }

    await connectDB();
    const updated = await Order.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    ).lean();

    if (!updated) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao atualizar pedido' }, { status: 500 });
  }
}