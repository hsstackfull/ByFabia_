'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CATALOG_PRODUCTS } from '@/lib/catalogData';
import { Plus, RefreshCw, FileCheck, Package } from 'lucide-react';

export default function AdminDashboardPage() {
  const [products, setProducts] = useState(CATALOG_PRODUCTS);
  const [orders, setOrders] = useState([
    { id: '#1042', client: 'Mariana Costa', item: 'Vestido Cálice (Sob Medida)', total: 2490, stage: 'EM_CONFECCAO', nfe: 'EMITIDA' },
    { id: '#1041', client: 'Clara Mendes', item: 'Conjunto Trama Milano (Tam M)', total: 3100, stage: 'ENVIADO', nfe: 'EMITIDA' },
  ]);

  const [newPieceName, setNewPieceName] = useState('');
  const [newPieceYarn, setNewPieceYarn] = useState('');
  const [newPiecePrice, setNewPiecePrice] = useState('');
  const [freeShippingMin, setFreeShippingMin] = useState(2500);

  function handleAddPiece(e: React.FormEvent) {
    e.preventDefault();
    if (!newPieceName || !newPiecePrice) return;
    setProducts([
      {
        id: `bf-${Date.now()}`,
        slug: newPieceName.toLowerCase().replace(/\s+/g, '-'),
        name: newPieceName.toUpperCase(),
        collection: 'Coleção Ateliê Nº 01',
        yarn: newPieceYarn || '100% Algodão Egípcio',
        craftingDays: 12,
        price: Number(newPiecePrice),
        freeShipping: Number(newPiecePrice) >= freeShippingMin,
        colors: ['Cru Natural', 'Preto Profundo'],
        sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
        description: 'Peça artesanal exclusiva BYFABIA.',
        careGuide: ['Lavar à mão com sabão neutro.'],
        image: CATALOG_PRODUCTS[0].image,
      },
      ...products,
    ]);
    setNewPieceName('');
    setNewPieceYarn('');
    setNewPiecePrice('');
  }

  function advanceOrderStage(orderId: string) {
    const stages = ['SELECAO_FIOS', 'EM_CONFECCAO', 'REVISAO_ATELIE', 'ENVIADO', 'ENTREGUE'];
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextIdx = (stages.indexOf(o.stage) + 1) % stages.length;
        return { ...o, stage: stages[nextIdx] };
      })
    );
  }

  return (
    <div className="min-h-screen bg-white text-prada-black">
      <header className="border-b border-black px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg tracking-[0.28em]">BYFABIA — ATELIÊ ADMIN</span>
        </div>
        <Link href="/" className="text-[10px] uppercase tracking-[0.2em] border border-black px-3 py-1.5 hover:bg-black hover:text-white">
          VER LOJA
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-8 py-10 space-y-10">
        {/* Métricas Principais */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="border border-black p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">VENDAS DO MÊS</span>
            <p className="font-serif text-2xl mt-2">R$ 48.920</p>
          </div>
          <div className="border border-black p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">ENCOMENDAS ATIVAS</span>
            <p className="font-serif text-2xl mt-2">{orders.length}</p>
          </div>
          <div className="border border-black p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">REGRA FRETE GRÁTIS</span>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm">R$</span>
              <input
                type="number"
                value={freeShippingMin}
                onChange={(e) => setFreeShippingMin(Number(e.target.value))}
                className="w-24 border-b border-black font-serif text-xl focus:outline-none"
              />
            </div>
          </div>
          <div className="border border-black p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">INTEGRAÇÕES ATIVAS</span>
            <p className="text-xs font-medium mt-2">Mercado Livre API • NF-e Gov.br</p>
          </div>
        </div>

        {/* Cadastro Rápido em 1 Bloco */}
        <section className="border border-prada-border bg-prada-cream p-6">
          <h2 className="text-xs uppercase tracking-[0.22em] font-medium mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4" /> CADASTRAR NOVA PEÇA DE CROCHÊ
          </h2>
          <form onSubmit={handleAddPiece} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="NOME DA PEÇA"
              value={newPieceName}
              onChange={(e) => setNewPieceName(e.target.value)}
              className="h-11 px-3 bg-white border border-prada-border text-xs tracking-wider"
            />
            <input
              type="text"
              placeholder="COMPOSIÇÃO DO FIO"
              value={newPieceYarn}
              onChange={(e) => setNewPieceYarn(e.target.value)}
              className="h-11 px-3 bg-white border border-prada-border text-xs tracking-wider"
            />
            <input
              type="number"
              required
              placeholder="PREÇO (R$)"
              value={newPiecePrice}
              onChange={(e) => setNewPiecePrice(e.target.value)}
              className="h-11 px-3 bg-white border border-prada-border text-xs tracking-wider"
            />
            <button
              type="submit"
              className="h-11 bg-black text-white text-xs uppercase tracking-[0.2em] hover:bg-neutral-800"
            >
              + PUBLICAR PEÇA
            </button>
          </form>
        </section>

        {/* Gestão Dinâmica de Encomendas */}
        <section className="border border-black p-6">
          <h2 className="text-xs uppercase tracking-[0.22em] font-medium mb-4 flex items-center gap-2">
            <Package className="w-4 h-4" /> GESTÃO DE ENCOMENDAS & STATUS EM UM TOQUE
          </h2>
          <div className="divide-y divide-prada-border">
            {orders.map((order) => (
              <div key={order.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium tracking-wider">
                    PEDIDO {order.id} — {order.item}
                  </p>
                  <p className="text-[11px] text-prada-graphite">
                    Cliente: {order.client} • R$ {order.total.toLocaleString('pt-BR')} •{' '}
                    <span className="inline-flex items-center gap-1 text-black">
                      <FileCheck className="w-3 h-3" /> NF-e {order.nfe}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase tracking-[0.2em] border border-black px-3 py-1.5">
                    {order.stage.replace('_', ' ')}
                  </span>
                  <button
                    onClick={() => advanceOrderStage(order.id)}
                    className="flex items-center gap-1.5 bg-black text-white px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:bg-neutral-800"
                  >
                    <RefreshCw className="w-3 h-3" /> AVANÇAR ETAPA
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
