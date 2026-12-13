import mongoose, { Schema, models } from 'mongoose';

const StoreSettingsSchema = new Schema({
  key: { type: String, required: true, unique: true, default: 'default' },
  freeShippingMin: { type: Number, default: 2500 },
  defaultCraftingDays: { type: Number, default: 14 },
  collections: {
    type: [String],
    default: ['Coleção Ateliê Nº 01', 'Edição Editorial', 'Sob Medida Exclusivo'],
  },
  categories: {
    type: [String],
    default: ['Vestido', 'Conjunto', 'Top', 'Saia', 'Cardigã', 'Acessório'],
  },
  lastMercadoLivreSync: { type: Date },
}, { timestamps: true });

export default models.StoreSettings || mongoose.model('StoreSettings', StoreSettingsSchema);