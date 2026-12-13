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
      return NextResponse.json({ error: "Dados incompletos." }, { status: 400 });
    }

    await connectDB();
    await Order.findOneAndUpdate(
      { orderNumber },
      { $set: { nfeKey, nfeUrl, status: "shipped" } }
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Erro webhook NF-e" }, { status: 500 });
  }
}
