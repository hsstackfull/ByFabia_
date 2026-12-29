import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import OrderModel from '@/models/Order';

const Order = OrderModel as unknown as Model<any>;

const orderUpdateSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i),
  stage: z.enum(['SELECAO_FIOS', 'EM_CONFECCAO', 'REVISAO_ATELIE', 'ENVIADO', 'ENTREGUE']).optional(),
  nfe: z.enum(['EMITIDA', 'AGUARDANDO_PAGAMENTO']).optional(),
  trackingCode: z.string().trim().max(80).optional(),
}).strict().refine((data) => data.stage !== undefined || data.nfe !== undefined || data.trackingCode !== undefined);


export async function PATCH(req: Request) {
  if (!(await getCurrentAdmin())) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await readJsonBody(req, 4 * 1024);
    if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
    const parsed = orderUpdateSchema.safeParse(body.value);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos para atualização do pedido.' }, { status: 400 });
    }
    const { id, stage, nfe, trackingCode } = parsed.data;

    const updateFields: Record<string, unknown> = {};
    if (stage !== undefined) updateFields.productionStage = stage;
    if (nfe !== undefined) updateFields['invoice.status'] = nfe;
    if (trackingCode !== undefined) {
      updateFields['shipping.mercadoLivreShipmentId'] = trackingCode.toUpperCase();
    }

    await connectDB();
    const updated = await Order.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Erro ao atualizar pedido.' }, { status: 500 });
  }
}