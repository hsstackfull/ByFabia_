'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CATALOG_PRODUCTS } from '@/lib/catalogData';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  Package,
  Sparkles,
  CheckCircle2,
  SlidersHorizontal,
  ShoppingBag,
} from 'lucide-react';

interface AdminPiece {
  id: string;
  slug: string;
  name: string;
  collection: string;
  yarnComposition: string;
  craftingDays: number;
  price: number;
  freeShippingEligible: boolean;
  customMeasurementAvailable: boolean;
  colors: string[];
  sizes: string[];
  active: boolean;
  image?: string;
}

interface AdminOrder {
  id: string;
  client: string;
  email: string;
  item: string;
  total: number;
  stage: 'SELECAO_FIOS' | 'EM_CONFECCAO' | 'REVISAO_ATELIE' | 'ENVIADO' | 'ENTREGUE';
  nfe: 'PENDENTE' | 'EMITIDA';
}

const STAGES: { key: AdminOrder['stage']; label: string }[] = [
  { key: 'SELECAO_FIOS', label: 'Seleção de Fios' },
  { key: 'EM_CONFECCAO', label: 'Em Confecção' },
  { key: 'REVISAO_ATELIE', label: 'Revisão do Ateliê' },
  { key: 'ENVIADO', label: 'Enviado' },
  { key: 'ENTREGUE', label: 'Entregue' },
];

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<AdminPiece[]>(
    CATALOG_PRODUCTS.map((p: any, i: number) => ({
      id: p.id || `bf-${i + 1}`,
      slug: p.slug || `peca-${i + 1}`,
      name: (p.name || 'PEÇA ATELIÊ').toUpperCase(),
      collection: p.collection || 'Coleção Ateliê Nº 01',
      yarnComposition: p.yarnComposition || '100% Algodão Egípcio',
      craftingDays: Number(p.craftingDays || 10),
      price: Number(p.price || 1490),
      freeShippingEligible: Boolean(p.freeShippingEligible ?? Number(p.price || 0) >= 2500),
      customMeasurementAvailable: Boolean(p.customMeasurementAvailable ?? true),
      colors: Array.isArray(p.colors) && p.colors.length ? p.colors : ['Cru & Preto'],
      sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['PP', 'P', 'M', 'G'],
      active: p.active !== false,
      image: Array.isArray(p.images) ? p.images[0] : p.image,
    }))
  );

  const [orders, setOrders] = useState<AdminOrder[]>([
    {
      id: '#1042',
      client: 'Mariana Costa',
      email: 'mariana@exemplo.com',
      item: 'Vestido Cálice (Sob Medida)',
      total: 2490,
      stage: 'EM_CONFECCAO',
      nfe: 'EMITIDA',
    },
    {
      id: '#1041',
      client: 'Clara Mendes',
      email: 'clara@exemplo.com',
      item: 'Conjunto Trama Milano (Tam M)',
      total: 3100,
      stage: 'ENVIADO',
      nfe: 'EMITIDA',
    },
  ]);

  const [activeTab, setActiveTab] = useState<'pieces' | 'orders' | 'settings'>('pieces');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyActive, setOnlyActive] = useState(false);

  // Estado para criar nova peça
  const [newName, setNewName] = useState('');
  const [newCollection, setNewCollection] = useState('Coleção Ateliê Nº 01');
  const [newYarn, setNewYarn] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDays, setNewDays] = useState('10');
  const [newColors, setNewColors] = useState('Cru, Preto Ônix');
  const [newSizes, setNewSizes] = useState('PP, P, M, G');
  const [newCustomMeasure, setNewCustomMeasure] = useState(true);

  // Estado para editar peça existente
  const [editingPiece, setEditingPiece] = useState<AdminPiece | null>(null);
  const [editColorsText, setEditColorsText] = useState('');
  const [editSizesText, setEditSizesText] = useState('');

  // Configurações gerais
  const [freeShippingMin, setFreeShippingMin] = useState(2500);
  const [atelierNotice, setAtelierNotice] = useState(
    'Peças feitas à mão sob encomenda — envio rastreado para todo o Brasil.'
  );
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchTerm.trim() ||
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.yarnComposition.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.collection.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesActive = !onlyActive || p.active;
      return matchesSearch && matchesActive;
    });
  }, [products, searchTerm, onlyActive]);

  const totalPortfolioValue = useMemo(
    () => products.filter((p) => p.active).reduce((acc, p) => acc + p.price, 0),
    [products]
  );

  const totalOrdersValue = useMemo(
    () => orders.reduce((acc, o) => acc + o.total, 0),
    [orders]
  );

  function handleCreatePiece(e: React.FormEvent) {
    e.preventDefault();
    const numPrice = Number(newPrice);
    if (!newName.trim() || Number.isNaN(numPrice) || numPrice <= 0) return;

    const created: AdminPiece = {
      id: `bf-${Date.now()}`,
      slug: `${newName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`,
      name: newName.trim().toUpperCase(),
      collection: newCollection.trim() || 'Coleção Ateliê Nº 01',
      yarnComposition: newYarn.trim() || '100% Algodão Egípcio',
      craftingDays: Math.max(1, Number(newDays) || 10),
      price: numPrice,
      freeShippingEligible: numPrice >= freeShippingMin,
      customMeasurementAvailable: newCustomMeasure,
      colors: newColors
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      sizes: newSizes
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      active: true,
    };

    setProducts((prev) => [created, ...prev]);
    setNewName('');
    setNewYarn('');
    setNewPrice('');
    notify(`Peça "${created.name}" adicionada ao catálogo.`);
  }

  function openEditModal(piece: AdminPiece) {
    setEditingPiece({ ...piece });
    setEditColorsText(piece.colors.join(', '));
    setEditSizesText(piece.sizes.join(', '));
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPiece) return;

    const updated: AdminPiece = {
      ...editingPiece,
      name: editingPiece.name.trim().toUpperCase(),
      price: Math.max(0, Number(editingPiece.price) || 0),
      craftingDays: Math.max(1, Number(editingPiece.craftingDays) || 1),
      colors: editColorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      sizes: editSizesText
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    };

    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setEditingPiece(null);
    notify(`Peça "${updated.name}" atualizada.`);
  }

  function handleDeletePiece(id: string, name: string) {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    notify(`Peça "${name}" removida.`);
  }

  function handleToggleActive(id: string) {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  }

  function handleOrderStageChange(orderId: string, stage: AdminOrder['stage']) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stage } : o))
    );
    notify(`Pedido ${orderId} movido para ${STAGES.find((s) => s.key === stage)?.label}.`);
  }

  function handleIssueNfe(orderId: string) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, nfe: 'EMITIDA' } : o))
    );
    notify(`NF-e autenticada emitida para o pedido ${orderId}.`);
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F4F2EE] text-[#141413]">
      {/* Topbar Responsivo */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="font-serif text-lg tracking-[0.26em] uppercase sm:text-xl"
            >
              BYFABIA
            </Link>
            <span className="rounded-full bg-[#141413] px-2.5 py-1 text-[10px] tracking-[0.18em] text-white uppercase">
              Ateliê Admin
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('pieces')}
              className={`rounded-lg px-3 py-1.5 text-xs tracking-wider uppercase transition ${
                activeTab === 'pieces'
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#F4F2EE] text-[#141413] hover:bg-[#E5E2DC]'
              }`}
            >
              Peças ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`rounded-lg px-3 py-1.5 text-xs tracking-wider uppercase transition ${
                activeTab === 'orders'
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#F4F2EE] text-[#141413] hover:bg-[#E5E2DC]'
              }`}
            >
              Pedidos ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`rounded-lg px-3 py-1.5 text-xs tracking-wider uppercase transition ${
                activeTab === 'settings'
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#F4F2EE] text-[#141413] hover:bg-[#E5E2DC]'
              }`}
            >
              Regras
            </button>
            <Link
              href="/"
              className="ml-1 rounded-lg border border-[#141413] px-3 py-1.5 text-xs uppercase hover:bg-[#141413] hover:text-white"
            >
              Ver Loja
            </Link>
          </nav>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-[#141413] px-4 py-3 text-xs text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Métricas em Grid Responsivo */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
            <p className="text-[11px] tracking-[0.16em] text-[#6E6A63] uppercase">
              Peças no Catálogo
            </p>
            <p className="mt-2 font-serif text-2xl sm:text-3xl">
              {products.filter((p) => p.active).length}{' '}
              <span className="font-sans text-xs text-[#6E6A63]">
                / {products.length} total
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
            <p className="text-[11px] tracking-[0.16em] text-[#6E6A63] uppercase">
              Valor de Vitrine Ativa
            </p>
            <p className="mt-2 font-serif text-2xl sm:text-3xl">
              R$ {totalPortfolioValue.toLocaleString('pt-BR')}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
            <p className="text-[11px] tracking-[0.16em] text-[#6E6A63] uppercase">
              Volume de Pedidos
            </p>
            <p className="mt-2 font-serif text-2xl sm:text-3xl">
              R$ {totalOrdersValue.toLocaleString('pt-BR')}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
            <p className="text-[11px] tracking-[0.16em] text-[#6E6A63] uppercase">
              Frete Grátis a partir de
            </p>
            <p className="mt-2 font-serif text-2xl sm:text-3xl">
              R$ {freeShippingMin.toLocaleString('pt-BR')}
            </p>
          </div>
        </section>

        {/* ABA 1: PEÇAS (CRIAR, FILTRAR, EDITAR, ATIVAR/PAUSAR, EXCLUIR) */}
        {activeTab === 'pieces' && (
          <div className="space-y-6">
            {/* Formulário Completo para Nova Peça */}
            <form
              onSubmit={handleCreatePiece}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#B85D3B]" />
                <h2 className="text-xs font-semibold tracking-[0.18em] uppercase">
                  Cadastrar Nova Peça Artesanal
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nome da peça (ex: Vestido Sol)"
                  className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                />
                <input
                  type="text"
                  value={newYarn}
                  onChange={(e) => setNewYarn(e.target.value)}
                  placeholder="Composição / Fio (ex: 100% Linho)"
                  className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                />
                <input
                  type="text"
                  value={newCollection}
                  onChange={(e) => setNewCollection(e.target.value)}
                  placeholder="Coleção"
                  className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    min={1}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="Preço (R$)"
                    className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={newDays}
                    onChange={(e) => setNewDays(e.target.value)}
                    placeholder="Dias"
                    title="Prazo de confecção em dias"
                    className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newColors}
                    onChange={(e) => setNewColors(e.target.value)}
                    placeholder="Cores separadas por vírgula"
                    className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2 text-xs focus:border-[#141413] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newSizes}
                    onChange={(e) => setNewSizes(e.target.value)}
                    placeholder="Tamanhos (PP, P, M, G)"
                    className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2 text-xs focus:border-[#141413] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setNewCustomMeasure((v) => !v)}
                    className={`rounded-xl border px-3 py-2 text-xs transition ${
                      newCustomMeasure
                        ? 'border-[#141413] bg-[#F4F2EE] font-medium'
                        : 'border-[#E5E2DC] text-[#6E6A63]'
                    }`}
                  >
                    Sob Medida: {newCustomMeasure ? 'Sim' : 'Não'}
                  </button>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#141413] px-5 py-2.5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:opacity-90"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar Peça</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Barra de Busca e Filtro */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6A63]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar peça, fio ou coleção..."
                  className="w-full rounded-xl border border-[#E5E2DC] bg-white py-2.5 pl-10 pr-4 text-xs focus:border-[#141413] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setOnlyActive((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs uppercase transition ${
                  onlyActive
                    ? 'border-[#141413] bg-[#141413] text-white'
                    : 'border-[#E5E2DC] bg-white text-[#141413]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{onlyActive ? 'Apenas Ativas' : 'Todas as Peças'}</span>
              </button>
            </div>

            {/* Grade de Peças com Edição Completa */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((piece) => (
                <div
                  key={piece.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition ${
                    piece.active ? 'border-[#E5E2DC]' : 'border-[#E5E2DC]/60 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] tracking-[0.18em] text-[#6E6A63] uppercase">
                          {piece.collection} • {piece.craftingDays} dias
                        </span>
                        <h3 className="mt-1 font-serif text-lg tracking-wide uppercase">
                          {piece.name}
                        </h3>
                      </div>
                      <span className="text-sm font-semibold">
                        R$ {piece.price.toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-[#6E6A63]">{piece.yarnComposition}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {piece.sizes.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-[#F4F2EE] px-2 py-0.5 text-[10px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                      {piece.customMeasurementAvailable && (
                        <span className="rounded-md bg-[#B85D3B]/15 px-2 py-0.5 text-[10px] font-medium text-[#B85D3B]">
                          Sob Medida
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[11px] text-[#6E6A63]">
                      Cores: {piece.colors.join(', ')}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E5E2DC] pt-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(piece.id)}
                      className="rounded-lg border border-[#E5E2DC] px-2.5 py-1.5 text-[11px] uppercase hover:bg-[#F4F2EE]"
                    >
                      {piece.active ? 'Pausar' : 'Ativar'}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(piece)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1.5 text-[11px] font-medium text-white uppercase hover:opacity-90"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Editar Peça</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePiece(piece.id, piece.name)}
                        aria-label={`Excluir ${piece.name}`}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 2: PEDIDOS & CONFEÇÃO */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E2DC] bg-white p-5 lg:flex-row lg:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold">{order.id}</span>
                    <span className="text-sm font-semibold">{order.client}</span>
                    <span className="text-xs text-[#6E6A63]">({order.email})</span>
                  </div>
                  <p className="text-xs text-[#141413]">{order.item}</p>
                  <p className="text-xs font-medium">
                    Total: R$ {order.total.toLocaleString('pt-BR')} • NF-e:{' '}
                    <span className={order.nfe === 'EMITIDA' ? 'text-emerald-700' : 'text-amber-700'}>
                      {order.nfe}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={order.stage}
                    onChange={(e) =>
                      handleOrderStageChange(order.id, e.target.value as AdminOrder['stage'])
                    }
                    className="rounded-xl border border-[#E5E2DC] bg-[#F4F2EE] px-3 py-2 text-xs font-medium"
                  >
                    {STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>

                  {order.nfe !== 'EMITIDA' && (
                    <button
                      type="button"
                      onClick={() => handleIssueNfe(order.id)}
                      className="rounded-xl bg-[#141413] px-3.5 py-2 text-xs text-white uppercase"
                    >
                      Emitir NF-e
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ABA 3: REGRAS DO ATELIÊ */}
        {activeTab === 'settings' && (
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 space-y-4 max-w-2xl">
            <h2 className="text-xs font-semibold tracking-[0.18em] uppercase">
              Parâmetros Comerciais & Frete
            </h2>
            <div>
              <label className="block text-xs text-[#6E6A63]">
                Valor mínimo para Frete Grátis (R$)
              </label>
              <input
                type="number"
                value={freeShippingMin}
                onChange={(e) => setFreeShippingMin(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6E6A63]">
                Aviso Editorial do Ateliê
              </label>
              <textarea
                rows={3}
                value={atelierNotice}
                onChange={(e) => setAtelierNotice(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => notify('Regras do ateliê salvas.')}
              className="rounded-xl bg-[#141413] px-5 py-2.5 text-xs text-white uppercase"
            >
              Salvar Parâmetros
            </button>
          </div>
        )}
      </main>

      {/* MODAL DE EDIÇÃO COMPLETA DA PEÇA */}
      {editingPiece && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 text-[#141413] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-4">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-[#6E6A63] uppercase">
                  Editor do Catálogo
                </p>
                <h2 className="font-serif text-xl uppercase">{editingPiece.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPiece(null)}
                className="rounded-lg p-1.5 hover:bg-[#F4F2EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase text-[#6E6A63]">Nome da Peça</label>
                <input
                  type="text"
                  required
                  value={editingPiece.name}
                  onChange={(e) =>
                    setEditingPiece({ ...editingPiece, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">Preço (R$)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingPiece.price}
                  onChange={(e) =>
                    setEditingPiece({ ...editingPiece, price: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">
                  Prazo de Confecção (dias)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editingPiece.craftingDays}
                  onChange={(e) =>
                    setEditingPiece({
                      ...editingPiece,
                      craftingDays: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">
                  Fio / Composição
                </label>
                <input
                  type="text"
                  required
                  value={editingPiece.yarnComposition}
                  onChange={(e) =>
                    setEditingPiece({ ...editingPiece, yarnComposition: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">Coleção</label>
                <input
                  type="text"
                  value={editingPiece.collection}
                  onChange={(e) =>
                    setEditingPiece({ ...editingPiece, collection: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">Cores</label>
                <input
                  type="text"
                  value={editColorsText}
                  onChange={(e) => setEditColorsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#6E6A63]">Tamanhos</label>
                <input
                  type="text"
                  value={editSizesText}
                  onChange={(e) => setEditSizesText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5E2DC] px-3.5 py-2.5 text-xs"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#E5E2DC] pt-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPiece.customMeasurementAvailable}
                  onChange={(e) =>
                    setEditingPiece({
                      ...editingPiece,
                      customMeasurementAvailable: e.target.checked,
                    })
                  }
                />
                <span>Disponível sob medida</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPiece.freeShippingEligible}
                  onChange={(e) =>
                    setEditingPiece({
                      ...editingPiece,
                      freeShippingEligible: e.target.checked,
                    })
                  }
                />
                <span>Elegível a frete grátis</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPiece.active}
                  onChange={(e) =>
                    setEditingPiece({ ...editingPiece, active: e.target.checked })
                  }
                />
                <span>Peça ativa na vitrine</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingPiece(null)}
                className="rounded-xl border border-[#E5E2DC] px-4 py-2.5 text-xs uppercase"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#141413] px-6 py-2.5 text-xs font-medium tracking-[0.16em] text-white uppercase"
              >
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
