import { NextResponse } from 'next/server';

// Endpoint legado sem validação de assinatura nem processamento idempotente.
// Rejeita notificações até a integração oficial ser implementada e testada.
export async function POST() {
  return NextResponse.json({
    received: false,
    error: 'Webhook Mercado Livre ainda não está integrado. Use o webhook Mercado Pago configurado.',
  }, { status: 501 });
}
