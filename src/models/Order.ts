import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrder extends Document {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  status: "pending" | "paid" | "in_production" | "shipped" | "delivered";
  channel: "site" | "mercadolivre";
  externalOrderId?: string;
  nfeKey?: string;
  nfeUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerName: { type: String, required: true },
    subtotal: { type: Number, required: true },
    shippingCost: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "in_production", "shipped", "delivered"],
      default: "pending",
    },
    channel: { type: String, enum: ["site", "mercadolivre"], default: "site" },
    externalOrderId: { type: String },
    nfeKey: { type: String },
    nfeUrl: { type: String },
  },
  { timestamps: true }
);

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
