import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  email: string;
  name?: string;
  role: "admin" | "customer";
  otpCode?: string;
  otpExpiresAt?: Date;
  measurements?: {
    bust?: string;
    waist?: string;
    hips?: string;
  };
  address?: {
    cep?: string;
    street?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },
    role: { type: String, enum: ["admin", "customer"], default: "customer" },
    otpCode: { type: String },
    otpExpiresAt: { type: Date },
    measurements: {
      bust: String,
      waist: String,
      hips: String,
    },
    address: {
      cep: String,
      street: String,
    },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
