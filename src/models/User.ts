import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  authProvider: { type: String, enum: ['email', 'google', 'apple'], default: 'email' },
  phone: { type: String, trim: true, maxlength: 24 },
  cpf: { type: String, trim: true, maxlength: 14 },
  notes: { type: String, trim: true, maxlength: 1000 },
  address: {
    cep: { type: String, trim: true, maxlength: 9 },
    street: { type: String, trim: true, maxlength: 120 },
    number: { type: String, trim: true, maxlength: 20 },
    complement: { type: String, trim: true, maxlength: 80 },
    neighborhood: { type: String, trim: true, maxlength: 80 },
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, uppercase: true, maxlength: 2 },
  },
  measurements: {
    bust: { type: String, trim: true, maxlength: 10 },
    waist: { type: String, trim: true, maxlength: 10 },
    hips: { type: String, trim: true, maxlength: 10 },
  },
  // Gostos e Preferências do Cliente (Otimização de Perfil)
  preferences: {
    favoriteYarns: [{ type: String }], // ex: Algodão Egípcio, Seda Pura
    favoriteColors: [{ type: String }], // ex: Cru, Preto Profundo
    savedMeasurements: {
      bust: Number,
      waist: Number,
      hips: Number,
      length: Number,
    },
    wishlist: [{ type: String }],
    viewedProducts: [{ type: String }],
  },
  lgpdConsent: {
    accepted: { type: Boolean, required: true, default: true },
    acceptedAt: { type: Date, default: Date.now },
  },
  twoFactorCode: { type: String },
  twoFactorExpires: { type: Date },
}, { timestamps: true });

export default models.User || mongoose.model('User', UserSchema);
