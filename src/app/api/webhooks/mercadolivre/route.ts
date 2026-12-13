import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const topic = payload.topic || "";
    const resource = payload.resource || "";

    if (topic === "orders_v2" && resource) {
      await connectDB();
      const mlOrderId = String(resource).split("/").pop() || `ML-${Date.now()}`;

      await Order.findOneAndUpdate(
        { externalOrderId: mlOrderId },
        {
          $setOnInsert: {
            orderNumber: `BF-ML-${mlOrderId}`,
            customerEmail: "cliente.ml@mercadolivre.com.br",
            customerName: "Pedido Mercado Livre",
            items: [],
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

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error("Webhook Mercado Livre erro:", error);
    return NextResponse.json({ error: "Erro ao processar webhook ML" }, { status: 500 });
  }
}
