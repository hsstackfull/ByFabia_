import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProduct extends Document {
  sku: string;
  name: string;
  category: string;
  price: number;
  description: string;
  yarnDetails: string;
  productionDays: number;
  sizes: string[];
  colors: string[];
  image: string;
  stock: number;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: "ATELIÊ" },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    yarnDetails: { type: String, default: "Algodão Egípcio & Linho" },
    productionDays: { type: Number, default: 8 },
    sizes: { type: [String], default: ["P", "M", "G"] },
    colors: { type: [String], default: ["Cru & Preto"] },
    image: { type: String, required: true },
    stock: { type: Number, default: 4, min: 0 },
    featured: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default Product;
