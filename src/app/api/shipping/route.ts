import { NextRequest, NextResponse } from "next/server";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/catalogData";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawCep = String(body.cep || "").replace(/\D/g, "");
    const subtotal = Number(body.subtotal || 0);

    if (rawCep.length !== 8) {
      return NextResponse.json({ error: "CEP inválido. Digite 8 números." }, { status: 400 });
    }

    const prefix = Number(rawCep.slice(0, 2));
    const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

    let region = "Brasil";
    let basePac = 29.9;
    let baseSedex = 49.9;
    let pacDays = 8;
    let sedexDays = 3;

    if (prefix >= 20 && prefix <= 28) {
      region = "Rio de Janeiro (Local)";
      basePac = 16.9;
      baseSedex = 24.9;
      pacDays = 3;
      sedexDays = 1;
    } else if (prefix >= 1 && prefix <= 39) {
      region = "Sudeste";
      basePac = 21.9;
      baseSedex = 34.9;
      pacDays = 5;
      sedexDays = 2;
    } else if (prefix >= 80 && prefix <= 99) {
      region = "Sul";
      basePac = 26.9;
      baseSedex = 44.9;
      pacDays = 6;
      sedexDays = 3;
    }

    return NextResponse.json({
      cep: `${rawCep.slice(0, 5)}-${rawCep.slice(5)}`,
      region,
      freeShippingUnlocked: freeShipping,
      options: [
        {
          id: "pac",
          name: freeShipping ? "Envio Padrão (Frete Grátis VIP)" : "Envio Padrão (PAC)",
          price: freeShipping ? 0 : basePac,
          days: pacDays,
        },
        {
          id: "sedex",
          name: "Expresso Prioritário (SEDEX)",
          price: freeShipping ? Number((baseSedex * 0.5).toFixed(2)) : baseSedex,
          days: sedexDays,
        },
      ],
    });
  } catch {
    return NextResponse.json({ error: "Falha ao calcular frete." }, { status: 500 });
  }
}
