import { NextResponse } from 'next/server';

// Webhook oficial para receber notificações de Pagamento e Pedidos da API do Mercado Livre / Mercado Pago
export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const accessToken = process.env.MERCADOLIVRE_ACCESS_TOKEN;

    if (!accessToken) {
      return NextResponse.json({ error: 'Credenciais Mercado Livre não configuradas no servidor.' }, { status: 503 });
    }

    // Consulta o pagamento/pedido direto na API oficial do Mercado Livre
    if (payload.topic === 'payment' || payload.type === 'payment') {
      const paymentId = payload.data?.id || payload.resource?.split('/').pop();
      // 1. Validar status na API: https://api.mercadopago.com/v1/payments/${paymentId}
      // 2. Atualizar Order.paymentStatus = 'APROVADO' no MongoDB
      // 3. Disparar emissão automática da Nota Fiscal (SEFAZ / Gov.br)
      console.log(`[Mercado Livre Webhook] Pagamento recebido: ${paymentId}`);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Falha no processamento do webhook.' }, { status: 500 });
  }
}
