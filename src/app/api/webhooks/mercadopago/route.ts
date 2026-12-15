import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';

export const runtime = 'nodejs';

function isValidSignature(
  signatureHeader: string | null,
  requestId: string | null,
  dataId: string,
  secret: string,
): boolean {
  if (!signatureHeader || !requestId || !dataId) return false;

  const fields = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, ...value] = part.trim().split('=');
      return [key, value.join('=')];
    }),
  );
  const timestamp = fields.ts;
  const receivedHash = fields.v1;
  if (!timestamp || !/^\d+$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(receivedHash || '')) return false;

  // Mercado Pago sends ts in milliseconds for Orders notifications.
  const timestampMs = Number(timestamp);
  if (!Number.isSafeInteger(timestampMs) || Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
  const expectedHash = createHmac('sha256', secret).update(manifest).digest();
  const received = Buffer.from(receivedHash, 'hex');
  return received.length === expectedHash.length && timingSafeEqual(received, expectedHash);
}

export async function POST(request: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!secret || !accessToken || !process.env.MONGODB_URI) {
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 });
  }

  const url = new URL(request.url);
  const dataId = url.searchParams.get('data.id');
  const topic = url.searchParams.get('type');
  if (topic !== 'order') return NextResponse.json({ received: true, ignored: true });
  const requestId = request.headers.get('x-request-id');
  const signature = request.headers.get('x-signature');

  if (!dataId || !isValidSignature(signature, requestId, dataId, secret)) {
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 401 });
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(dataId)}`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' },
    );
    if (!response.ok) {
      return NextResponse.json({ error: 'Não foi possível consultar o pedido no Mercado Pago.' }, { status: 502 });
    }

    const paymentOrder = await response.json();
    const externalReference = paymentOrder.external_reference;
    if (typeof externalReference !== 'string' || !externalReference) {
      return NextResponse.json({ received: true, ignored: true });
    }

    await connectDB();
    const order = await mongoose.model('Order').findOne({ orderNumber: externalReference }).exec();
    if (!order) return NextResponse.json({ error: 'Pedido interno não localizado.' }, { status: 503 });

    // Never approve based only on the notification. Verify the fetched resource,
    // currency and full paid amount against the immutable internal order total.
    const expectedAmount = Number(order.totalAmount);
    const paidAmount = Number(paymentOrder.total_paid_amount);
    const totalAmount = Number(paymentOrder.total_amount);
    const isExactPaidOrder =
      paymentOrder.status === 'processed' &&
      paymentOrder.currency_id === 'BRL' &&
      Number.isFinite(expectedAmount) &&
      Number.isFinite(paidAmount) &&
      Number.isFinite(totalAmount) &&
      Math.abs(paidAmount - expectedAmount) < 0.01 &&
      Math.abs(totalAmount - expectedAmount) < 0.01;

    const update: Record<string, unknown> = { mercadoPagoOrderId: dataId };
    if (isExactPaidOrder) {
      update.paymentStatus = 'APROVADO';
    } else if (paymentOrder.status === 'refunded') {
      update.paymentStatus = 'ESTORNADO';
    } else if (order.paymentStatus !== 'APROVADO') {
      // Preserve PENDENTE for failed, canceled, expired or in-process orders.
      update.paymentStatus = 'PENDENTE';
    }

    await mongoose.model('Order').updateOne({ _id: order._id }, { $set: update }).exec();
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Falha ao processar notificação.' }, { status: 500 });
  }
}
