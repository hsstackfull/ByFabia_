import mongoose, { Schema, models } from 'mongoose';

const ProductSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  collectionName: { type: String, default: 'Coleção Ateliê Nº 01' },
  yarnComposition: { type: String, required: true }, // ex: 100% Algodão Egípcio
  craftingDays: { type: Number, default: 12 },
  price: { type: Number, required: true },
  freeShippingEligible: { type: Boolean, default: false },
  images: [{ type: String }],
  colors: [{ type: String }],
  sizes: [{ type: String }],
  customMeasurementAvailable: { type: Boolean, default: true },
  careInstructions: { type: String, default: 'Lavar exclusivamente à mão com sabão neutro. Secar à sombra na horizontal.' },
  mercadoLivreItemId: { type: String }, // Sincronização API Mercado Livre
  active: { type: Boolean, default: true },
}, { timestamps: true });

export default models.Product || mongoose.model('Product', ProductSchema);
