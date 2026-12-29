import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getSession } from '@/lib/auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import UserModel from '@/models/User';
import ProductModel from '@/models/Product';
import OrderModel from '@/models/Order';

export const runtime = 'nodejs';

const User = UserModel as unknown as Model<any>;
const Product = ProductModel as unknown as Model<any>;
const Order = OrderModel as unknown as Model<any>;

const checkoutSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1).max(100),
    quantity: z.number().int().min(1).max(10),
    size: z.string().min(1).max(40),
    color: z.string().min(1).max(60),
    customMeasurements: z.object({
      bust: z.string().max(10).optional(),
      waist: z.string().max(10).optional(),
      hips: z.string().max(10).optional(),
    }).optional(),
  }).strict()).min(1).max(20),
  cep: z.string().regex(/^\d{5}-?\d{3}$/),
}).strict();

function money(value: number) {
  return Math.round(value * 100) / 100;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Entre na sua conta para continuar.' }, { status: 401 });

  const body = await readJsonBody(request, 16 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
  const parsed = checkoutSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: 'Carrinho ou CEP inválido.' }, { status: 400 });

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!accessToken || !appUrl) {
    return NextResponse.json({ error: 'Pagamento temporariamente indisponível. A loja precisa configurar o Mercado Pago.' }, { status: 503 });
  }

  try {
    await connectDB();
    const user = await (User as any).findOne({ _id: session.userId, email: session.email }).lean().exec() as any | null;
    if (!user) return NextResponse.json({ error: 'Conta não encontrada.' }, { status: 401 });
    const address = user.address || {};
    const cep = parsed.data.cep.replace(/\D/g, '');
    if (!user.name || !user.cpf || !address.street || !address.number || !address.city || !address.state || String(address.cep || '').replace(/\D/g, '') !== cep) {
      return NextResponse.json({ error: 'Complete nome, CPF e endereço com o mesmo CEP no seu perfil antes de pagar.' }, { status: 400 });
    }

    const ids = parsed.data.items.map((item) => item.productId);
    const products = await Product.find({ $or: [{ _id: { $in: ids.filter((id) => /^[a-f0-9]{24}$/i.test(id)) } }, { slug: { $in: ids } }], active: true }).lean().exec();
    const productMap = new Map(products.map((product: any) => [String(product._id), product]));
    for (const product of products as any[]) productMap.set(String(product.slug), product);

    const orderItems = parsed.data.items.map((item) => {
      const product: any = productMap.get(item.productId);
      if (!product) throw new Error('PRODUCT_NOT_FOUND');
      if (!Array.isArray(product.sizes) || !product.sizes.includes(item.size) || !Array.isArray(product.colors) || !product.colors.includes(item.color)) {
        throw new Error('INVALID_VARIANT');
      }
      const price = Number(product.price);
      if (!Number.isFinite(price) || price <= 0) throw new Error('INVALID_PRICE');
      return {
        productId: String(product._id),
        name: String(product.name),
        price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        ...(item.customMeasurements ? { customMeasurements: {
          bust: Number(item.customMeasurements.bust || 0),
          waist: Number(item.customMeasurements.waist || 0),
          hips: Number(item.customMeasurements.hips || 0),
        } } : {}),
      };
    });

    const subtotal = money(orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0));
    const freeShipping = subtotal >= 2500 || products.some((p: any) => p.freeShippingEligible);
    const shippingCost = freeShipping ? 0 : (['0','1','2','3'].includes(cep[0]) ? 48 : 85);
    const total = money(subtotal + shippingCost);
    const orderNumber = 'BF' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

    const order = await Order.create({
      orderNumber,
      customerEmail: session.email,
      customerName: user.name,
      customerCpf: user.cpf,
      items: orderItems,
      shipping: {
        cep,
        address: [address.street, address.number, address.complement, address.neighborhood, address.city, address.state].filter(Boolean).join(', '),
        cost: shippingCost,
        isFreeShipping: freeShipping,
      },
      totalAmount: total,
      paymentStatus: 'PENDENTE',
      termsAcceptedAt: new Date(),
    });

    const origin = (appUrl.startsWith('http') ? appUrl : 'https://' + appUrl).replace(/\/$/, '');
    const preferencePayload = {
      external_reference: orderNumber,
      statement_descriptor: 'BYFABIA',
      items: orderItems.map((item) => ({
        id: item.productId,
        title: item.name + ' - ' + item.size + ' - ' + item.color,
        quantity: item.quantity,
        currency_id: 'BRL',
        unit_price: item.price,
      })).concat(shippingCost > 0 ? [{
        id: 'shipping',
        title: 'Frete',
        quantity: 1,
        currency_id: 'BRL',
        unit_price: shippingCost,
      }] : []),
      payer: { name: user.name, email: session.email },
      back_urls: {
        success: origin + '/checkout/resultado?status=success&pedido=' + encodeURIComponent(orderNumber),
        pending: origin + '/checkout/resultado?status=pending&pedido=' + encodeURIComponent(orderNumber),
        failure: origin + '/checkout/resultado?status=failure&pedido=' + encodeURIComponent(orderNumber),
      },
      auto_return: 'approved',
      notification_url: origin + '/api/webhooks/mercadopago',
      metadata: { orderNumber },
    };

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(preferencePayload),
      cache: 'no-store',
    });
    const preference = await mpResponse.json().catch(() => ({}));
    if (!mpResponse.ok || !preference.init_point || !preference.id) {
      await Order.deleteOne({ _id: order._id });
      console.error('[CHECKOUT] Mercado Pago preference creation failed:', mpResponse.status);
      return NextResponse.json({ error: 'Não foi possível iniciar o pagamento. Verifique a configuração do Mercado Pago.' }, { status: 502 });
    }

    await Order.updateOne({ _id: order._id }, { $set: { mercadoPagoPreferenceId: String(preference.id) } });
    return NextResponse.json({ checkoutUrl: preference.init_point, orderNumber });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (code === 'PRODUCT_NOT_FOUND') return NextResponse.json({ error: 'Um produto do carrinho não está mais disponível.' }, { status: 400 });
    if (code === 'INVALID_VARIANT') return NextResponse.json({ error: 'Confira tamanho e cor dos produtos.' }, { status: 400 });
    console.error('[CHECKOUT] Order creation failed.');
    return NextResponse.json({ error: 'Não foi possível preparar seu pedido.' }, { status: 500 });
  }
}
