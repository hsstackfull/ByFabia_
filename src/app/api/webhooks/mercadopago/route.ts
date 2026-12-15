import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Order from '@/models/Order';

export const runtime = 'nodejs';

function isValidSignature(
  signatureHeader: string | null,
  requestId: string | null,
  dataId: string,
  secret: string,
): boolean {
  if (!signatureHeader || !requestId || !dataId) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, ...value] = part.trim().split('=');
      return [key, value.join('=')];
    }),
  );
  const timestamp = parts.ts;
  const receivedHash = parts.v1;

  if (!timestamp || !/^[a-f0-9]{64}$/i.test(receivedHash || '')) return false;

  const manifest = `id:${dataId};request-id:${requestId};ts:${timestamp};`;
  const expectedHash = createHmac('sha256', secret).update(manifest).digest();
  const received = Buffer.from(receivedHash, 'hex');

  return received.length === expectedHash.length && timingSafeEqual(received, expectedHash);
}

export async function POST(request: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

  if (!secret || !accessToken) {
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 });
  }

  const url = new URL(request.url);
  const dataId = url.searchParams.get('data.id');
  const requestId = request.headers.get('x-request-id');
  const signature = request.headers.get('x-signature');

  if (!dataId || !isValidSignature(signature, requestId, dataId, secret)) {
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 401 });
  }

  const topic = url.searchParams.get('type');
  if (topic && topic !== 'order') {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(dataId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      },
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
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ error: 'Banco de dados não configurado.' }, { status: 503 });
    }

    const update: Record<string, unknown> = { mercadoPagoOrderId: dataId };
    if (paymentOrder.status === 'processed') {
      update.paymentStatus = 'APROVADO';
    } else if (paymentOrder.status === 'refunded') {
      update.paymentStatus = 'ESTORNADO';
    }

    const order = await Order.findOneAndUpdate(
      { orderNumber: externalReference },
      { $set: update },
      { new: true },
    );

    if (!order) {
      // Retornar erro permite que o Mercado Pago tente novamente caso o pedido
      // ainda esteja sendo persistido pela aplicação.
      return NextResponse.json({ error: 'Pedido interno ainda não localizado.' }, { status: 503 });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Falha ao processar notificação.' }, { status: 500 });
  }
}
