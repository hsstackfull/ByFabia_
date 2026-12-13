import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderNumber = String(body.orderNumber || "").trim();
    const nfeKey = String(body.nfeKey || "").trim();
    const nfeUrl = String(body.nfeUrl || "").trim();

    if (!orderNumber || !nfeKey) {
      return NextResponse.json({ error: "orderNumber e nfeKey são obrigatórios." }, { status: 400 });
    }

    await connectDB();
    const updated = await Order.findOneAndUpdate(
      { orderNumber },
      {
        $set: {
          nfeKey,
          nfeUrl,
          status: "shipped",
        },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, orderNumber: updated.orderNumber });
  } catch (error) {
    console.error("Webhook NF-e erro:", error);
    return NextResponse.json({ error: "Erro ao atualizar NF-e" }, { status: 500 });
  }
}
