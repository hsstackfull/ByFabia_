import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import ProductModel from '@/models/Product';
import StoreSettingsModel from '@/models/StoreSettings';
import { CATALOG_PRODUCTS } from '@/lib/catalogData';

const Product = ProductModel as unknown as Model<any>;
const StoreSettings = StoreSettingsModel as unknown as Model<any>;

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const conn = await connectDB();
    if (!conn) {
      return NextResponse.json({
        products: CATALOG_PRODUCTS,
        freeShippingMin: 2500,
        source: 'fallback',
      });
    }

    let settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
    if (!settings) {
      settings = await StoreSettings.create({
        key: 'default',
        freeShippingMin: 2500,
        defaultCraftingDays: 14,
      });
    }

    let dbProducts: any[] = await Product.find({ active: true }).sort({ createdAt: -1 }).lean();

    if (dbProducts.length === 0) {
      const seedDocs = CATALOG_PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        collectionName: p.collection,
        yarnComposition: p.yarn,
        craftingDays: p.craftingDays,
        price: p.price,
        freeShippingEligible: p.freeShipping,
        images: [p.image],
        colors: p.colors,
        sizes: p.sizes,
        description: p.description,
        careInstructions: p.careGuide.join(' '),
        active: true,
      }));
      await Product.insertMany(seedDocs);
      dbProducts = await Product.find({ active: true }).sort({ createdAt: -1 }).lean();
    }

    const formatted = dbProducts.map((p) => ({
      id: String(p._id),
      slug: p.slug,
      name: p.name,
      collection: p.collectionName || 'Coleção Ateliê Nº 01',
      yarn: p.yarnComposition || '100% Algodão Egípcio',
      craftingDays: p.craftingDays || 12,
      price: Number(p.price || 0),
      freeShipping: Boolean(p.freeShippingEligible),
      colors: Array.isArray(p.colors) && p.colors.length ? p.colors : ['Cru Natural', 'Preto Profundo'],
      sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
      description: p.description || 'Peça artesanal exclusiva BYFABIA.',
      careGuide: p.careInstructions
        ? [p.careInstructions]
        : ['Lavar exclusivamente à mão com sabão neutro.'],
      image: Array.isArray(p.images) && p.images[0] ? p.images[0] : '/images/peca-1.jpeg',
    }));

    return NextResponse.json({
      products: formatted,
      freeShippingMin: Number(settings?.freeShippingMin ?? 2500),
      source: 'mongodb',
    });
  } catch (err: any) {
    console.error('[API PRODUCTS] Erro:', err);
    return NextResponse.json({
      products: CATALOG_PRODUCTS,
      freeShippingMin: 2500,
      source: 'fallback',
    });
  }
}