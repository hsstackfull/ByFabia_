import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema({
  name: { type: String, required: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  authProvider: { type: String, enum: ['email', 'google', 'apple'], default: 'email' },
  phone: { type: String, maxlength: 30, default: '' },
  cpf: { type: String, maxlength: 14, default: '' },
  notes: { type: String, maxlength: 1000, default: '' },
  address: {
    cep: { type: String, maxlength: 9, default: '' },
    street: { type: String, maxlength: 160, default: '' },
    number: { type: String, maxlength: 30, default: '' },
    complement: { type: String, maxlength: 100, default: '' },
    neighborhood: { type: String, maxlength: 100, default: '' },
    city: { type: String, maxlength: 100, default: '' },
    state: { type: String, maxlength: 2, default: '' },
  },
  measurements: {
    bust: { type: String, maxlength: 10, default: '' },
    waist: { type: String, maxlength: 10, default: '' },
    hips: { type: String, maxlength: 10, default: '' },
  },
  preferences: {
    favoriteYarns: [{ type: String, maxlength: 60 }],
    favoriteColors: [{ type: String, maxlength: 60 }],
    savedMeasurements: {
      bust: String, waist: String, hips: String, length: Number,
    },
    wishlist: [{ type: String }],
    viewedProducts: [{ type: String }],
  },
  lgpdConsent: {
    accepted: { type: Boolean, required: true, default: true },
    acceptedAt: { type: Date, default: Date.now },
  },
  twoFactorCode: { type: String, select: false },
  twoFactorExpires: { type: Date, select: false },
  twoFactorAttempts: { type: Number, default: 0, select: false },
  twoFactorLastSentAt: { type: Date, select: false },
}, { timestamps: true });

export default models.User || mongoose.model('User', UserSchema);
