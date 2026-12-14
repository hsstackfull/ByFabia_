import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  authProvider: { type: String, enum: ['email', 'google', 'apple'], default: 'email' },
  preferences: {
    favoriteYarns: [{ type: String }],
    favoriteColors: [{ type: String }],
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
    accepted: { type: Boolean, required: true, default: false },
    acceptedAt: { type: Date },
  },
  twoFactorCodeHash: { type: String, select: false },
  twoFactorExpires: { type: Date, select: false },
  twoFactorAttempts: { type: Number, default: 0, select: false },
  twoFactorSentAt: { type: Date, select: false },
  twoFactorWindowStartedAt: { type: Date, select: false },
  twoFactorWindowCount: { type: Number, default: 0, select: false },
}, { timestamps: true });

export default models.User || mongoose.model('User', UserSchema);
