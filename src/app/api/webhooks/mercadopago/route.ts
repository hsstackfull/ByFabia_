import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import OrderModel from '@/models/Order';

export const runtime = 'nodejs';
const Order = OrderModel as unknown as Model<any>;

function validSignature(header: string | null, requestId: string | null, dataId: string, secret: string) {
  if (!header || !requestId || !dataId) return false;
  const fields = Object.fromEntries(header.split(',').map((part) => {
    const [key, ...value] = part.trim().split('=');
    return [key, value.join('=')];
  }));
  const ts = fields.ts;
  const receivedHash = fields.v1;
  if (!ts || !/^\d+$/.test(ts) || !/^[a-f0-9]{64}$/i.test(receivedHash || '')) return false;
  const timestamp = Number(ts);
  if (!Number.isSafeInteger(timestamp) || Math.abs(Date.now() - timestamp) > 5 * 60 * 1000) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  const received = Buffer.from(receivedHash, 'hex');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!secret || !token || !process.env.MONGODB_URI) {
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get('type') || url.searchParams.get('topic');
  const dataId = url.searchParams.get('data.id') || url.searchParams.get('id');
  if (type !== 'payment' || !dataId) return NextResponse.json({ received: true, ignored: true });

  if (!validSignature(request.headers.get('x-signature'), request.headers.get('x-request-id'), dataId, secret)) {
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 401 });
  }

  try {
    const paymentResponse = await fetch('https://api.mercadopago.com/v1/payments/' + encodeURIComponent(dataId), {
      headers: { Authorization: 'Bearer ' + token },
      cache: 'no-store',
    });
    if (!paymentResponse.ok) return NextResponse.json({ error: 'Não foi possível consultar o pagamento.' }, { status: 502 });
    const payment = await paymentResponse.json();
    if (typeof payment.external_reference !== 'string' || !payment.external_reference) {
      return NextResponse.json({ received: true, ignored: true });
    }

    await connectDB();
    const order = await Order.findOne({ orderNumber: payment.external_reference }).exec();
    if (!order) return NextResponse.json({ error: 'Pedido interno não localizado.' }, { status: 404 });

    const expected = Number(order.totalAmount);
    const paid = Number(payment.transaction_amount);
    if (payment.currency_id !== 'BRL' || !Number.isFinite(expected) || !Number.isFinite(paid) || Math.abs(expected - paid) >= 0.01) {
      return NextResponse.json({ error: 'Valor ou moeda do pagamento não confere.' }, { status: 409 });
    }

    const update: Record<string, unknown> = { mercadoPagoPaymentId: String(payment.id) };
    if (payment.status === 'approved') update.paymentStatus = 'APROVADO';
    else if (payment.status === 'refunded' || payment.status === 'charged_back') update.paymentStatus = 'ESTORNADO';
    else if (order.paymentStatus !== 'APROVADO') update.paymentStatus = 'PENDENTE';

    await Order.updateOne({ _id: order._id }, { $set: update }).exec();
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Falha ao processar notificação.' }, { status: 500 });
  }
}
