import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    if (payload.topic === "orders_v2" && payload.resource) {
      await connectDB();
      const mlOrderId = String(payload.resource).split("/").pop() || `ML-${Date.now()}`;
      await Order.findOneAndUpdate(
        { externalOrderId: mlOrderId },
        {
          $setOnInsert: {
            orderNumber: `BF-ML-${mlOrderId}`,
            customerEmail: "cliente.ml@mercadolivre.com.br",
            customerName: "Pedido Mercado Livre",
            subtotal: 0,
            shippingCost: 0,
            total: 0,
            status: "paid",
            channel: "mercadolivre",
            externalOrderId: mlOrderId,
          },
        },
        { upsert: true }
      );
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Erro webhook ML" }, { status: 500 });
  }
}
