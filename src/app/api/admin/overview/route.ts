import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { getSession } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import ProductModel from '@/models/Product';
import OrderModel from '@/models/Order';
import StoreSettingsModel from '@/models/StoreSettings';
import { CATALOG_PRODUCTS } from '@/lib/catalogData';

const Product = ProductModel as unknown as Model<any>;
const Order = OrderModel as unknown as Model<any>;
const StoreSettings = StoreSettingsModel as unknown as Model<any>;

export const dynamic = 'force-dynamic';

const DEFAULT_COLLECTIONS = ['Coleção Ateliê Nº 01', 'Edição Editorial', 'Sob Medida Exclusivo'];
const DEFAULT_CATEGORIES = ['Vestido', 'Conjunto', 'Top', 'Saia', 'Cardigã', 'Acessório'];

function inferCategory(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('conjunto')) return 'Conjunto';
  if (n.includes('top') || n.includes('blusa')) return 'Top';
  if (n.includes('saia')) return 'Saia';
  if (n.includes('cardig')) return 'Cardigã';
  return 'Vestido';
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  try {
    await connectDB();

    let settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
    if (!settings) {
      settings = await StoreSettings.create({
        key: 'default',
        freeShippingMin: 2500,
        defaultCraftingDays: 14,
        collections: DEFAULT_COLLECTIONS,
        categories: DEFAULT_CATEGORIES,
      });
    }

    let dbProducts: any[] = await Product.find({ active: true }).sort({ createdAt: -1 }).lean();
    if (dbProducts.length === 0) {
      const seedDocs = CATALOG_PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        collectionName: p.collection,
        category: inferCategory(p.name),
        yarnComposition: p.yarn,
        craftingDays: p.craftingDays,
        price: p.price,
        freeShippingEligible: p.freeShipping,
        images: [p.image],
        colors: p.colors,
        sizes: p.sizes,
        careInstructions: p.careGuide.join(' '),
        active: true,
      }));
      await Product.insertMany(seedDocs);
      dbProducts = await Product.find({ active: true }).sort({ createdAt: -1 }).lean();
    }

    const dbOrders: any[] = await Order.find({}).sort({ createdAt: -1 }).lean();

    const products = dbProducts.map((p) => ({
      id: String(p._id),
      slug: p.slug,
      name: p.name,
      collection: p.collectionName || 'Coleção Ateliê Nº 01',
      category: p.category || inferCategory(p.name || ''),
      yarn: p.yarnComposition,
      craftingDays: p.craftingDays || 12,
      price: Number(p.price || 0),
      freeShipping: Boolean(p.freeShippingEligible),
      colors: p.colors || ['Cru Natural', 'Preto Profundo'],
      sizes: p.sizes || ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
      description: p.description || 'Peça artesanal exclusiva BYFABIA.',
      careGuide: [p.careInstructions || 'Lavar à mão com sabão neutro.'],
      image: Array.isArray(p.images) && p.images[0] ? p.images[0] : '/images/peca-1.jpeg',
    }));

    const orders = dbOrders.map((o) => {
      const firstItem = Array.isArray(o.items) && o.items[0] ? o.items[0] : null;
      const itemLabel = firstItem
        ? `${firstItem.name}${firstItem.size ? ` (${firstItem.size})` : ''}${
            o.items.length > 1 ? ` +${o.items.length - 1}` : ''
          }`
        : 'Encomenda Sob Medida';
      const hasCustom = Array.isArray(o.items)
        ? o.items.some((it: any) => it.size === 'SOB MEDIDA' || it.customMeasurements?.bust)
        : false;

      return {
        id: String(o._id),
        orderNumber: o.orderNumber || `#${String(o._id).slice(-4).toUpperCase()}`,
        client: o.customerName || 'Cliente BYFABIA',
        contact: o.customerEmail || '',
        item: itemLabel,
        total: Number(o.totalAmount || 0),
        stage: o.productionStage || 'SELECAO_FIOS',
        nfe: o.invoice?.status === 'EMITIDA' ? 'EMITIDA' : 'PENDENTE',
        trackingCode: o.shipping?.mercadoLivreShipmentId || '',
        customOrder: hasCustom,
      };
    });

    const totalRevenue = orders.reduce((acc, o) => acc + o.total, 0);

    return NextResponse.json({
      products,
      orders,
      totalRevenue,
      settings: {
        freeShippingMin: Number(settings.freeShippingMin ?? 2500),
        defaultCraftingDays: Number(settings.defaultCraftingDays ?? 14),
        collections:
          Array.isArray(settings.collections) && settings.collections.length
            ? settings.collections
            : DEFAULT_COLLECTIONS,
        categories:
          Array.isArray(settings.categories) && settings.categories.length
            ? settings.categories
            : DEFAULT_CATEGORIES,
        lastMercadoLivreSync: settings.lastMercadoLivreSync || null,
      },
    });
  } catch (err: any) {
    console.error('[ADMIN OVERVIEW] Erro:', err);
    return NextResponse.json({ error: err.message || 'Erro ao carregar dados' }, { status: 500 });
  }
}