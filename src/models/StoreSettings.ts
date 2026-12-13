import mongoose, { Schema, models } from 'mongoose';

const StoreSettingsSchema = new Schema({
  key: { type: String, required: true, unique: true, default: 'default' },
  freeShippingMin: { type: Number, default: 2500 },
  defaultCraftingDays: { type: Number, default: 14 },
  lastMercadoLivreSync: { type: Date },
}, { timestamps: true });

export default models.StoreSettings || mongoose.model('StoreSettings', StoreSettingsSchema);