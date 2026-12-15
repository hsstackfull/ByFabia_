import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';

type CheckoutItem = {
  productId: string;
  quantity: number;
  size: string;
  color: string;
  customMeasurements?: { bust?: number; waist?: number; hips?: number };
};

const clean = (value: unknown, max = 120) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

function validCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (base: string, factor: number) => {
    let sum = 0;
    for (const char of base) sum += Number(char) * factor--;
    const result = (sum * 10) % 11;
    return result === 10 ? 0 : result;
  };
  return digit(cpf.slice(0, 9), 10) === Number(cpf[9]) &&
    digit(cpf.slice(0, 10), 11) === Number(cpf[10]);
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Faça login para finalizar a compra.' }, { status: 401 });
    }

    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json({ error: 'Pagamento ainda não configurado.' }, { status: 503 });
    }

    const body = await req.json();
    const items = body?.items as CheckoutItem[];
    const paymentMethod = clean(body?.paymentMethod, 20);
    if (body?.termsAccepted !== true) {
      return NextResponse.json({ error: 'É necessário aceitar os termos da compra.' }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
      return NextResponse.json({ error: 'Sacola inválida.' }, { status: 400 });
    }
    if (paymentMethod !== 'pix' && paymentMethod !== 'credit_card') {
      return NextResponse.json({ error: 'Meio de pagamento inválido.' }, { status: 400 });
    }

    await connectDB();
    // Resolve the registered model by name to avoid the union type produced by
    // mongoose.models.User | mongoose.model() in this project's model export.
    const user = (await mongoose.model('User').findOne({ email: session.email.toLowerCase() }).lean().exec()) as unknown as {
      name?: unknown;
      cpf?: unknown;
      address?: Record<string, unknown>;
    } | null;
    if (!user) return NextResponse.json({ error: 'Perfil não localizado.' }, { status: 404 });

    const customerName = clean(user.name, 120);
    const customerCpf = clean(user.cpf, 14);
    const address = user.address || {};
    const cep = clean(address.cep, 9).replace(/\D/g, '');
    const street = clean(address.street, 120);
    const number = clean(address.number, 20);
    const neighborhood = clean(address.neighborhood, 80);
    const city = clean(address.city, 80);
    const state = clean(address.state, 2).toUpperCase();
    if (customerName.length < 2 || !validCpf(customerCpf) || cep.length !== 8 ||
        !street || !number || !neighborhood || !city || !/^[A-Z]{2}$/.test(state)) {
      return NextResponse.json({
        error: 'Complete seu perfil com CPF válido e endereço de entrega antes de pagar.',
        code: 'PROFILE_INCOMPLETE',
      }, { status: 422 });
    }

    const normalized = items.map((item) => ({
      productId: clean(item?.productId, 64),
      quantity: Number(item?.quantity),
      size: clean(item?.size, 30),
      color: clean(item?.color, 50),
      customMeasurements: item?.customMeasurements,
    }));
    if (normalized.some((item) => !mongoose.isValidObjectId(item.productId) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10 ||
        !item.size || !item.color)) {
      return NextResponse.json({ error: 'Um ou mais itens da sacola são inválidos.' }, { status: 400 });
    }

    const ids = [...new Set(normalized.map((item) => item.productId))];
    const products: any[] = await mongoose.model('Product').find({ _id: { $in: ids }, active: true }).lean().exec();
    if (products.length !== ids.length) {
      return NextResponse.json({ error: 'Um produto não está mais disponível.' }, { status: 409 });
    }

    const byId = new Map(products.map((product) => [String(product._id), product]));
    const orderItems = normalized.map((item) => {
      const product: any = byId.get(item.productId);
      if (!product.sizes?.includes(item.size) || !product.colors?.includes(item.color)) {
        throw new Error('VARIANT_INVALID');
      }
      const measures = item.size === 'SOB MEDIDA' ? item.customMeasurements : undefined;
      if (item.size === 'SOB MEDIDA' && (!measures ||
          ![measures.bust, measures.waist, measures.hips].every((v) => Number.isFinite(Number(v)) && Number(v) >= 20 && Number(v) <= 250))) {
        throw new Error('MEASUREMENTS_INVALID');
      }
      return {
        productId: String(product._id),
        name: clean(product.name, 150),
        price: Number(product.price),
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        ...(measures ? { customMeasurements: {
          bust: Number(measures.bust), waist: Number(measures.waist), hips: Number(measures.hips),
        } } : {}),
      };
    });

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json({ error: 'Total do pedido inválido.' }, { status: 400 });
    }

    const settings: any = await mongoose.model('StoreSettings').findOne({ key: 'default' }).lean().exec();
    const freeShippingMin = Number(settings?.freeShippingMin ?? 2500);
    const hasFreeItem = normalized.some((item) => Boolean((byId.get(item.productId) as any)?.freeShippingEligible));
    const freeShipping = subtotal >= freeShippingMin || hasFreeItem;
    const shippingCost = freeShipping ? 0 : (['0', '1', '2', '3'].includes(cep[0]) ? 48 : 85);
    const total = Number((subtotal + shippingCost).toFixed(2));

    const orderNumber = randomUUID();
    const order = await mongoose.model('Order').create({
      orderNumber,
      customerEmail: session.email.toLowerCase(),
      customerName,
      customerCpf: customerCpf.replace(/\D/g, ''),
      items: orderItems,
      shipping: {
        cep, address: [street, number, neighborhood, city, state].join(', '),
        cost: shippingCost, isFreeShipping: freeShipping,
      },
      totalAmount: total,
      termsAcceptedAt: new Date(),
      paymentStatus: 'PENDENTE',
    });

    const paymentMethodPayload: Record<string, unknown> = paymentMethod === 'pix'
      ? { id: 'pix', type: 'bank_transfer' }
      : {
          id: clean(body?.card?.paymentMethodId, 40),
          type: 'credit_card',
          token: clean(body?.card?.token, 100),
          installments: Number(body?.card?.installments),
        };

    if (paymentMethod === 'credit_card' &&
        (!paymentMethodPayload.id || !paymentMethodPayload.token ||
         !Number.isInteger(Number(paymentMethodPayload.installments)) ||
         Number(paymentMethodPayload.installments) < 1 || Number(paymentMethodPayload.installments) > 12)) {
      await mongoose.model('Order').deleteOne({ _id: order._id }).exec();
      return NextResponse.json({ error: 'Dados do cartão incompletos. Confira os dados e tente novamente.' }, { status: 400 });
    }

    const paymentPayload: Record<string, unknown> = {
      type: 'online',
      processing_mode: 'automatic',
      total_amount: total.toFixed(2),
      external_reference: orderNumber,
      payer: { email: session.email.toLowerCase() },
      transactions: {
        payments: [{
          amount: total.toFixed(2),
          payment_method: paymentMethodPayload,
          ...(paymentMethod === 'pix' ? { expiration_time: 'PT24H' } : {}),
        }],
      },
    };

    const mpResponse = await fetch('https://api.mercadopago.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': orderNumber,
      },
      body: JSON.stringify(paymentPayload),
      cache: 'no-store',
    });
    const mpData: any = await mpResponse.json().catch(() => null);
    if (!mpResponse.ok || !mpData?.id) {
      await mongoose.model('Order').deleteOne({ _id: order._id }).exec();
      console.error('[CHECKOUT] Mercado Pago recusou criação da order:', mpResponse.status, mpData?.message || mpData?.error);
      return NextResponse.json({ error: 'Não foi possível iniciar o pagamento. Revise os dados e tente novamente.' }, { status: 502 });
    }

    await mongoose.model('Order').updateOne({ _id: order._id }, { $set: { mercadoPagoOrderId: String(mpData.id) } }).exec();
    const transaction = mpData.transactions?.payments?.[0] || {};
    const method = transaction.payment_method || {};

    return NextResponse.json({
      ok: true,
      orderNumber,
      total,
      payment: paymentMethod === 'pix' ? {
        method: 'pix',
        status: transaction.status || mpData.status,
        qrCode: method.qr_code || null,
        qrCodeBase64: method.qr_code_base64 || null,
        ticketUrl: method.ticket_url || null,
      } : {
        method: 'credit_card',
        status: transaction.status || mpData.status,
        statusDetail: transaction.status_detail || mpData.status_detail || null,
      },
    });
  } catch (error: any) {
    if (error?.message === 'VARIANT_INVALID') {
      return NextResponse.json({ error: 'Tamanho ou cor indisponível para um dos produtos.' }, { status: 400 });
    }
    if (error?.message === 'MEASUREMENTS_INVALID') {
      return NextResponse.json({ error: 'Informe medidas válidas para a peça sob medida.' }, { status: 400 });
    }
    console.error('[CHECKOUT] Erro ao criar pedido:', error);
    return NextResponse.json({ error: 'Erro interno ao iniciar o checkout.' }, { status: 500 });
  }
}
