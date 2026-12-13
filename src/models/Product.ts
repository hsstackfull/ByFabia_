import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProduct extends Document {
  sku: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  description: string;
  yarnDetails: string;
  productionDays: number;
  sizes: string[];
  colors: string[];
  image: string;
  badge?: string;
  stock: number;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: "Vestidos" },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number },
    description: { type: String, required: true },
    yarnDetails: { type: String, default: "100% Algodão Mercerizado" },
    productionDays: { type: Number, default: 5 },
    sizes: { type: [String], default: ["P", "M", "G"] },
    colors: { type: [String], default: ["Off-White"] },
    image: { type: String, required: true },
    badge: { type: String },
    stock: { type: Number, default: 5, min: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default Product;
