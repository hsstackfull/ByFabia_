import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  authProvider: { type: String, enum: ['email', 'google', 'apple'], default: 'email' },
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
