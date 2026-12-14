import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';

function verifyMercadoPagoSignature(req: Request, dataId: string): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const signature = req.headers.get('x-signature') || '';
  const requestId = req.headers.get('x-request-id') || '';
  if (!secret || !signature || !requestId || !dataId) return false;

  const fields = Object.fromEntries(
    signature.split(',').map((part) => {
      const [key, ...rest] = part.trim().split('=');
      return [key, rest.join('=')];
    })
  );
  const timestamp = fields.ts;
  const received = fields.v1;
  if (!timestamp || !received || !/^\d+$/.test(timestamp)) return false;

  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
  const expected = createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(received, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const dataId = String(payload?.data?.id || new URL(req.url).searchParams.get('data.id') || '');
    const type = String(payload?.type || payload?.topic || '');

    if (type !== 'payment' && type !== 'payment.updated') {
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    if (!verifyMercadoPagoSignature(req, dataId)) {
      return NextResponse.json({ error: 'Assinatura do webhook inválida.' }, { status: 401 });
    }

    if (!process.env.MERCADOLIVRE_ACCESS_TOKEN) {
      return NextResponse.json({ error: 'Credenciais do provedor não configuradas.' }, { status: 503 });
    }

    // A assinatura foi validada, mas não existe ainda um fluxo persistente
    // que vincule o pagamento ao pedido e atualize seu estado no MongoDB.
    return NextResponse.json({
      received: true,
      processed: false,
      reason: 'PAYMENT_ORDER_SYNC_NOT_IMPLEMENTED',
    }, { status: 501 });
  } catch {
    return NextResponse.json({ error: 'Falha no processamento do webhook.' }, { status: 400 });
  }
}
