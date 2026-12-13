import { NextRequest, NextResponse } from "next/server";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/catalogData";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawCep = String(body.cep || "").replace(/\D/g, "");
    const subtotal = Number(body.subtotal || 0);

    if (rawCep.length !== 8) {
      return NextResponse.json({ error: "CEP inválido." }, { status: 400 });
    }

    const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

    return NextResponse.json({
      cep: `${rawCep.slice(0, 5)}-${rawCep.slice(5)}`,
      options: [
        {
          id: "courier-standard",
          name: freeShipping ? "ENTREGA ATELIÊ (FRETE GRÁTIS)" : "ENTREGA PADRÃO",
          price: freeShipping ? 0 : 35,
          days: 6,
        },
        {
          id: "courier-express",
          name: "ENVIO EXPRESSO",
          price: freeShipping ? 0 : 65,
          days: 2,
        },
      ],
    });
  } catch {
    return NextResponse.json({ error: "Falha ao calcular frete." }, { status: 500 });
  }
}
