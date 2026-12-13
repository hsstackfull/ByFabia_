import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrderItem {
  sku: string;
  name: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  items: IOrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  status: "pending" | "paid" | "in_production" | "shipped" | "delivered" | "cancelled";
  channel: "site" | "mercadolivre";
  externalOrderId?: string;
  nfeKey?: string;
  nfeUrl?: string;
  trackingCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerName: { type: String, required: true },
    items: [
      {
        sku: String,
        name: String,
        size: String,
        color: String,
        quantity: Number,
        unitPrice: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    shippingCost: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "in_production", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    channel: { type: String, enum: ["site", "mercadolivre"], default: "site" },
    externalOrderId: { type: String },
    nfeKey: { type: String },
    nfeUrl: { type: String },
    trackingCode: { type: String },
  },
  { timestamps: true }
);

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
