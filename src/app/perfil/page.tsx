'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, FileText, Heart, Ruler, CheckCircle2 } from 'lucide-react';

export default function CustomerProfilePage() {
  const [favoriteYarns, setFavoriteYarns] = useState<string[]>(['Algodão Egípcio', 'Seda Pura']);
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleYarn = (yarn: string) => {
    setFavoriteYarns((prev) =>
      prev.includes(yarn) ? prev.filter((y) => y !== yarn) : [...prev, yarn]
    );
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="min-h-screen bg-prada-cream text-prada-black">
      <header className="bg-white border-b border-prada-border px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-serif text-xl tracking-[0.3em]">BYFABIA</Link>
        <span className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">ÁREA PRIVATIVA DO CLIENTE</span>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 py-10 space-y-8">
        {/* Linha do Tempo da Confecção Artesanal */}
        <section className="bg-white border border-prada-border p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-prada-border pb-4 mb-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">PEDIDO #1042 • SOB MEDIDA</p>
              <h1 className="font-serif text-xl tracking-[0.15em] mt-1">VESTIDO CÁLICE — CRU NATURAL</h1>
            </div>
            <span className="mt-2 md:mt-0 inline-block bg-black text-white text-[10px] uppercase tracking-[0.2em] px-3 py-1.5">
              ETAPA ATUAL: EM CONFECÇÃO NO ATELIÊ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            {[
              { step: '01. SELEÇÃO DOS FIOS', done: true, desc: 'Algodão Egípcio certificado separado.' },
              { step: '02. TECELAGEM MANUAL', done: true, desc: 'Pontos geométricos em execução.' },
              { step: '03. REVISÃO ATELIÊ', done: false, desc: 'Controle de medidas e acabamento.' },
              { step: '04. ENVIO & PASSAPORTE', done: false, desc: 'Despacho segurado e NF-e emitida.' },
            ].map((item, i) => (
              <div key={i} className={`p-4 border ${item.done ? 'border-black bg-prada-cream' : 'border-prada-border opacity-60'}`}>
                <p className="text-[10px] font-semibold tracking-[0.18em]">{item.step}</p>
                <p className="text-[11px] text-prada-graphite mt-1.5">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Passaporte Digital + Nota Fiscal Gov.br */}
          <div className="mt-6 pt-6 border-t border-prada-border flex flex-wrap gap-3">
            <button className="flex items-center gap-2 border border-black px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors">
              <ShieldCheck className="w-4 h-4" /> PASSAPORTE DIGITAL #BF-2026-0042
            </button>
            <button className="flex items-center gap-2 border border-prada-border px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] hover:border-black transition-colors">
              <FileText className="w-4 h-4" /> BAIXAR NOTA FISCAL (SEFAZ / GOV.BR)
            </button>
          </div>
        </section>

        {/* Perfil Otimizado: Gostos e Preferências Salvas */}
        <section className="bg-white border border-prada-border p-6 md:p-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs uppercase tracking-[0.22em] font-medium flex items-center gap-2">
              <Heart className="w-4 h-4" /> SEUS GOSTOS & CURADORIA PERSONALIZADA
            </h2>
            {savedNotice && (
              <span className="text-[10px] uppercase tracking-widest flex items-center gap-1 text-black">
                <CheckCircle2 className="w-3.5 h-3.5" /> PREFERÊNCIAS SALVAS
              </span>
            )}
          </div>
          <p className="text-xs text-prada-graphite mb-4">
            Selecione seus fios preferidos para receber recomendações exclusivas do ateliê:
          </p>
          <div className="flex flex-wrap gap-2">
            {['Algodão Egípcio', 'Seda Pura', 'Linho Cru', 'Algodão Mercerizado'].map((yarn) => {
              const active = favoriteYarns.includes(yarn);
              return (
                <button
                  key={yarn}
                  onClick={() => toggleYarn(yarn)}
                  className={`px-4 py-2 text-xs border transition-colors ${
                    active ? 'border-black bg-black text-white' : 'border-prada-border hover:border-black'
                  }`}
                >
                  {yarn}
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-6 border-t border-prada-border">
            <h3 className="text-[10px] uppercase tracking-[0.2em] font-medium flex items-center gap-2 mb-3">
              <Ruler className="w-4 h-4" /> SUAS MEDIDAS SALVAS (ATELIÊ SOB MEDIDA)
            </h3>
            <div className="grid grid-cols-3 gap-3 max-w-md text-xs">
              <div className="border border-prada-border p-3">
                <span className="block text-[9px] text-prada-graphite">BUSTO</span>
                <strong>88 cm</strong>
              </div>
              <div className="border border-prada-border p-3">
                <span className="block text-[9px] text-prada-graphite">CINTURA</span>
                <strong>68 cm</strong>
              </div>
              <div className="border border-prada-border p-3">
                <span className="block text-[9px] text-prada-graphite">QUADRIL</span>
                <strong>96 cm</strong>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
