import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  email: string;
  name?: string;
  phone?: string;
  role: "admin" | "customer";
  otpCode?: string;
  otpExpiresAt?: Date;
  measurements?: {
    bust?: string;
    waist?: string;
    hips?: string;
    height?: string;
  };
  address?: {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: ["admin", "customer"], default: "customer" },
    otpCode: { type: String },
    otpExpiresAt: { type: Date },
    measurements: {
      bust: String,
      waist: String,
      hips: String,
      height: String,
    },
    address: {
      cep: String,
      street: String,
      number: String,
      complement: String,
      neighborhood: String,
      city: String,
      state: String,
    },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
