import { NextResponse } from 'next/server';

// Regra configurável de Frete Grátis BYFABIA
const FREE_SHIPPING_THRESHOLD = 2500; // R$ 2.500,00

export async function POST(req: Request) {
  try {
    const { cep, subtotal, hasFreeShippingItem } = await req.json();
    const cleanCep = String(cep || '').replace(/\D/g, '');

    if (cleanCep.length !== 8) {
      return NextResponse.json({ error: 'CEP inválido. Informe 8 dígitos.' }, { status: 400 });
    }

    const qualifiesForFree = subtotal >= FREE_SHIPPING_THRESHOLD || Boolean(hasFreeShippingItem);
    const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

    // Cálculo baseado na faixa de CEP (integrável com API Mercado Envios)
    const isSoutheast = ['0', '1', '2', '3'].includes(cleanCep[0]);
    const standardCost = isSoutheast ? 48 : 85;
    const estimatedDays = isSoutheast ? 3 : 7;

    return NextResponse.json({
      cep: cleanCep,
      isFreeShipping: qualifiesForFree,
      shippingCost: qualifiesForFree ? 0 : standardCost,
      remainingForFree,
      threshold: FREE_SHIPPING_THRESHOLD,
      estimatedDeliveryDays: estimatedDays,
      carrier: 'Mercado Envios / Entrega Segurada Ateliê',
    });
  } catch {
    return NextResponse.json({ error: 'Erro ao calcular frete.' }, { status: 500 });
  }
}
