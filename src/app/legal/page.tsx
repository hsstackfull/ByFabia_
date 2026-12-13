import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-sand-50 px-4 py-12">
      <div className="mx-auto max-w-3xl rounded-2xl border border-sand-200 bg-white p-8 shadow-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-sand-800 hover:text-terracotta-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar para a loja
        </Link>

        <h1 className="mt-6 font-serif text-3xl text-sand-900">
          Produção Artesanal, Prazos & Trocas
        </h1>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-sand-800">
          <section>
            <h2 className="font-serif text-lg text-sand-900">1. Tempo de Confecção Manual</h2>
            <p className="mt-1">
              As peças ByFabia são tecidas à mão por artesãs especializadas. O prazo de confecção varia entre 3 e 7 dias úteis conforme a complexidade dos pontos, somado ao prazo da transportadora escolhida.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg text-sand-900">2. Política de Trocas e Devoluções</h2>
            <p className="mt-1">
              Em conformidade com o Código de Defesa do Consumidor, você dispõe de até 7 dias corridos após o recebimento para solicitar troca ou devolução de peças em tamanho padrão, desde que estejam sem sinais de uso e com a tag original lacrada.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg text-sand-900">3. Cuidados com Peças em Crochê</h2>
            <p className="mt-1">
              Lavar exclusivamente à mão com sabão neutro e água fria. Não torcer e secar sempre na horizontal à sombra para preservar a tensão original dos fios de algodão egípcio.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
