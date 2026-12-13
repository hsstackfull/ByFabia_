import React from "react";
import Link from "next/link";

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-atelier-paper px-6 py-12 text-atelier-ink">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="text-xs tracking-[0.18em] uppercase underline">
          VOLTAR
        </Link>
        <h1 className="font-serif text-2xl tracking-[0.08em] uppercase">
          ATELIÊ, PRODUÇÃO & TROCAS
        </h1>
        <p className="text-xs leading-relaxed text-atelier-muted">
          Peças confeccionadas manualmente sob encomenda com prazos de 7 a 12 dias úteis. Trocas em até 7 dias corridos após o recebimento conforme o CDC.
        </p>
      </div>
    </div>
  );
}
