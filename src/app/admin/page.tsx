'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { CrochetProduct } from '@/lib/catalogData';
import {
  LayoutGrid,
  Package,
  Sparkles,
  Settings,
  Plus,
  RefreshCw,
  FileCheck,
  Search,
  Trash2,
  CheckCircle2,
  Truck,
} from 'lucide-react';

type AdminTab = 'overview' | 'orders' | 'catalog' | 'settings';

type OrderStage =
  | 'SELECAO_FIOS'
  | 'EM_CONFECCAO'
  | 'REVISAO_ATELIE'
  | 'ENVIADO'
  | 'ENTREGUE';

interface AdminOrder {
  id: string;
  orderNumber: string;
  client: string;
  contact: string;
  item: string;
  total: number;
  stage: OrderStage;
  nfe: 'PENDENTE' | 'EMITIDA';
  trackingCode: string;
  customOrder: boolean;
}

const STAGES: OrderStage[] = [
  'SELECAO_FIOS',
  'EM_CONFECCAO',
  'REVISAO_ATELIE',
  'ENVIADO',
  'ENTREGUE',
];

const STAGE_LABELS: Record<OrderStage, string> = {
  SELECAO_FIOS: 'Seleção de Fios',
  EM_CONFECCAO: 'Em Confecção',
  REVISAO_ATELIE: 'Revisão Ateliê',
  ENVIADO: 'Enviado',
  ENTREGUE: 'Entregue',
};

const LOCAL_IMAGES = [
  { label: 'Peça 01 (Vestido)', value: '/images/peca-1.jpeg' },
  { label: 'Peça 02 (Conjunto)', value: '/images/peca-2.jpeg' },
  { label: 'Peça 03 (Top)', value: '/images/peca-3.jpeg' },
  { label: 'Peça 04 (Saia)', value: '/images/peca-4.jpeg' },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<CrochetProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const [orderSearch, setOrderSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'TODAS' | OrderStage>('TODAS');
  const [catalogSearch, setCatalogSearch] = useState('');

  const [newPieceName, setNewPieceName] = useState('');
  const [newPieceYarn, setNewPieceYarn] = useState('');
  const [newPiecePrice, setNewPiecePrice] = useState('');
  const [newPieceImage, setNewPieceImage] = useState('/images/peca-1.jpeg');

  const [freeShippingMin, setFreeShippingMin] = useState(2500);
  const [defaultCraftingDays, setDefaultCraftingDays] = useState(14);
  const [mlSyncStatus, setMlSyncStatus] = useState('Pronto para sincronizar');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  function notify(msg: string) {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }

  async function loadDatabaseData() {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar dados do banco');

      setProducts(data.products || []);
      setOrders(data.orders || []);
      setTotalRevenue(Number(data.totalRevenue || 0));
      if (data.settings) {
        setFreeShippingMin(Number(data.settings.freeShippingMin ?? 2500));
        setDefaultCraftingDays(Number(data.settings.defaultCraftingDays ?? 14));
        if (data.settings.lastMercadoLivreSync) {
          const dt = new Date(data.settings.lastMercadoLivreSync);
          setMlSyncStatus(`Última sincronização: ${dt.toLocaleString('pt-BR')}`);
        }
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao conectar com o banco de dados.');
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    loadDatabaseData();
  }, []);

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.stage !== 'ENTREGUE').length,
    [orders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStage = stageFilter === 'TODAS' || o.stage === stageFilter;
      const q = orderSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.client.toLowerCase().includes(q) ||
        o.item.toLowerCase().includes(q);
      return matchesStage && matchesQuery;
    });
  }, [orders, stageFilter, orderSearch]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.yarn.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q)
    );
  }, [products, catalogSearch]);

  async function handleAddPiece(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(newPiecePrice);
    if (!newPieceName.trim() || !numericPrice || numericPrice <= 0) return;

    setSaving(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPieceName,
          yarn: newPieceYarn,
          price: numericPrice,
          image: newPieceImage,
          craftingDays: defaultCraftingDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar peça');

      setProducts((prev) => [data.product, ...prev]);
      setNewPieceName('');
      setNewPieceYarn('');
      setNewPiecePrice('');
      notify(`Peça "${data.product.name}" salva no banco de dados.`);
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePiece(id: string, name: string) {
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Erro ao remover peça do banco');
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify(`Peça "${name}" removida do catálogo.`);
    } catch (err: any) {
      notify(err.message);
    }
  }

  async function toggleProductFreeShipping(id: string, currentValue: boolean) {
    const nextValue = !currentValue;
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, freeShipping: nextValue } : p))
    );
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, freeShipping: nextValue }),
      });
      if (!res.ok) throw new Error('Erro ao salvar frete grátis da peça');
      notify('Regra de frete grátis da peça atualizada no banco.');
    } catch (err: any) {
      notify(err.message);
      loadDatabaseData();
    }
  }

  async function patchOrderInDb(
    orderId: string,
    payload: { stage?: OrderStage; nfe?: 'PENDENTE' | 'EMITIDA'; trackingCode?: string },
    successMsg: string
  ) {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, ...payload }),
      });
      if (!res.ok) throw new Error('Erro ao salvar pedido no banco');
      notify(successMsg);
    } catch (err: any) {
      notify(err.message);
      loadDatabaseData();
    }
  }

  function advanceOrderStage(order: AdminOrder) {
    const nextIdx = (STAGES.indexOf(order.stage) + 1) % STAGES.length;
    const nextStage = STAGES[nextIdx];
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, stage: nextStage } : o))
    );
    patchOrderInDb(
      order.id,
      { stage: nextStage },
      `Pedido ${order.orderNumber} → ${STAGE_LABELS[nextStage]}`
    );
  }

  function setOrderStageDirect(order: AdminOrder, nextStage: OrderStage) {
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, stage: nextStage } : o))
    );
    patchOrderInDb(
      order.id,
      { stage: nextStage },
      `Pedido ${order.orderNumber} → ${STAGE_LABELS[nextStage]}`
    );
  }

  function toggleOrderNfe(order: AdminOrder) {
    const nextNfe = order.nfe === 'EMITIDA' ? 'PENDENTE' : 'EMITIDA';
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, nfe: nextNfe } : o))
    );
    patchOrderInDb(
      order.id,
      { nfe: nextNfe },
      `NF-e do pedido ${order.orderNumber}: ${nextNfe}`
    );
  }

  function handleTrackingChange(orderId: string, trackingCode: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, trackingCode: trackingCode.toUpperCase() } : o
      )
    );
  }

  function handleTrackingBlur(order: AdminOrder) {
    patchOrderInDb(
      order.id,
      { trackingCode: order.trackingCode },
      `Rastreio salvo para ${order.orderNumber}.`
    );
  }

  async function handleSaveSettings() {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freeShippingMin, defaultCraftingDays }),
      });
      if (!res.ok) throw new Error('Erro ao salvar regras no banco');
      notify('Regras salvas no MongoDB Atlas.');
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncMercadoLivre() {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markSynced: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error('Erro ao registrar sincronização');
      if (data.settings?.lastMercadoLivreSync) {
        setMlSyncStatus(
          `Última sincronização: ${new Date(data.settings.lastMercadoLivreSync).toLocaleString('pt-BR')}`
        );
      }
      notify('Sincronização registrada no banco de dados.');
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'VISÃO GERAL', icon: <LayoutGrid className="w-4 h-4" /> },
    {
      id: 'orders',
      label: 'ENCOMENDAS',
      icon: <Package className="w-4 h-4" />,
      badge: activeOrdersCount,
    },
    {
      id: 'catalog',
      label: 'PEÇAS',
      icon: <Sparkles className="w-4 h-4" />,
      badge: products.length,
    },
    { id: 'settings', label: 'REGRAS', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-white text-prada-black pb-24 md:pb-12 overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-black bg-white px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-serif text-base sm:text-lg tracking-[0.22em] sm:tracking-[0.28em] uppercase truncate">
            BYFABIA
          </span>
          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-prada-graphite border-l border-neutral-300 pl-2.5">
            ATELIÊ ADMIN
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadDatabaseData}
            title="Atualizar dados do banco"
            className="text-[10px] uppercase tracking-[0.18em] border border-neutral-300 px-2.5 py-2 hover:border-black transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/perfil"
            className="text-[10px] uppercase tracking-[0.18em] border border-neutral-300 px-3 py-2 hover:border-black transition-colors whitespace-nowrap"
          >
            PERFIL
          </Link>
          <Link
            href="/"
            className="text-[10px] uppercase tracking-[0.18em] border border-black bg-black text-white px-3 py-2 hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            VER LOJA
          </Link>
        </div>
      </header>

      <nav className="hidden md:block border-b border-prada-border bg-[#FAF9F6]">
        <div className="max-w-6xl mx-auto px-6 flex items-center gap-2 h-12">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-4 text-[11px] uppercase tracking-[0.2em] flex items-center gap-2 border transition-colors ${
                  active
                    ? 'bg-black text-white border-black font-medium'
                    : 'bg-white text-black border-neutral-200 hover:border-black'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 text-[9px] ${
                      active ? 'bg-white text-black' : 'bg-neutral-100 text-black'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {feedbackBanner && (
          <div className="border border-black bg-[#FAF9F6] px-4 py-3 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
        )}

        {loadingData ? (
          <div className="border border-neutral-200 p-10 text-center text-xs uppercase tracking-[0.2em] text-neutral-500">
            CARREGANDO DADOS DO MONGODB ATLAS...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
                    SINCRONIZADO COM MONGODB ATLAS
                  </p>
                  <h1 className="font-serif text-xl sm:text-2xl tracking-[0.14em] uppercase mt-1">
                    PAINEL DO ATELIÊ
                  </h1>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="border border-black p-4 sm:p-5 bg-white">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite block">
                      VENDAS REGISTRADAS
                    </span>
                    <p className="font-serif text-xl sm:text-2xl mt-2">
                      R$ {totalRevenue.toLocaleString('pt-BR')}
                    </p>
                  </div>

                  <div className="border border-black p-4 sm:p-5 bg-white">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite block">
                      ENCOMENDAS ATIVAS
                    </span>
                    <p className="font-serif text-xl sm:text-2xl mt-2">{activeOrdersCount}</p>
                  </div>

                  <div className="border border-black p-4 sm:p-5 bg-white">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite block">
                      PEÇAS NO CATÁLOGO
                    </span>
                    <p className="font-serif text-xl sm:text-2xl mt-2">{products.length}</p>
                  </div>

                  <div className="border border-black p-4 sm:p-5 bg-white">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite block">
                      FRETE GRÁTIS A PARTIR
                    </span>
                    <p className="font-serif text-xl sm:text-2xl mt-2">
                      R$ {freeShippingMin.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-neutral-200 bg-[#FAF9F6] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">
                        PRODUÇÃO & ENTREGA
                      </p>
                      <h2 className="font-serif text-lg uppercase tracking-[0.12em] mt-1">
                        ENCOMENDAS DO BANCO
                      </h2>
                      <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                        Avance etapas da confecção, controle NF-e e informe rastreio salvando direto no banco.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="h-11 w-full bg-black text-white text-[11px] uppercase tracking-[0.2em] hover:bg-neutral-800 transition-colors"
                    >
                      GERENCIAR ENCOMENDAS ({orders.length})
                    </button>
                  </div>

                  <div className="border border-neutral-200 bg-[#FAF9F6] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">
                        VITRINE & COLEÇÃO
                      </p>
                      <h2 className="font-serif text-lg uppercase tracking-[0.12em] mt-1">
                        NOVA PEÇA DE CROCHÊ
                      </h2>
                      <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                        Cadastre criações no MongoDB Atlas para aparecerem imediatamente na vitrine da loja.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="h-11 w-full border border-black bg-white text-black text-[11px] uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors"
                    >
                      ABRIR CATÁLOGO ({products.length})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
                      PRODUÇÃO ARTESANAL & LOGÍSTICA
                    </p>
                    <h1 className="font-serif text-xl sm:text-2xl tracking-[0.14em] uppercase mt-1">
                      ENCOMENDAS ({filteredOrders.length})
                    </h1>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Buscar pedido ou cliente..."
                      className="w-full h-11 pl-9 pr-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {(['TODAS', ...STAGES] as const).map((st) => {
                    const isSelected = stageFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStageFilter(st)}
                        className={`h-9 px-3.5 text-[10px] uppercase tracking-[0.16em] whitespace-nowrap border shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-neutral-700 border-neutral-200 hover:border-black'
                        }`}
                      >
                        {st === 'TODAS' ? 'TODAS' : STAGE_LABELS[st]}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-black bg-white p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold tracking-wider">
                              PEDIDO {order.orderNumber}
                            </span>
                            {order.customOrder && (
                              <span className="text-[9px] uppercase tracking-[0.18em] bg-[#FAF9F6] border border-neutral-300 px-2 py-0.5">
                                SOB MEDIDA
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-medium mt-1">{order.item}</p>
                          <p className="text-[11px] text-prada-graphite">
                            {order.client} • {order.contact}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="font-serif text-lg">
                            R$ {order.total.toLocaleString('pt-BR')}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleOrderNfe(order)}
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] underline mt-0.5 hover:opacity-70"
                          >
                            <FileCheck className="w-3.5 h-3.5" />
                            <span>NF-e: {order.nfe}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                        <select
                          aria-label={`Etapa do pedido ${order.orderNumber}`}
                          value={order.stage}
                          onChange={(e) =>
                            setOrderStageDirect(order, e.target.value as OrderStage)
                          }
                          className="h-11 px-3 border border-neutral-300 bg-white text-xs uppercase tracking-[0.14em] focus:border-black focus:outline-none"
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s}>
                              {STAGE_LABELS[s]}
                            </option>
                          ))}
                        </select>

                        <div className="relative flex items-center">
                          <Truck className="w-4 h-4 text-neutral-400 absolute left-3" />
                          <input
                            type="text"
                            value={order.trackingCode}
                            onChange={(e) => handleTrackingChange(order.id, e.target.value)}
                            onBlur={() => handleTrackingBlur(order)}
                            placeholder="CÓDIGO DE RASTREIO"
                            className="w-full h-11 pl-9 pr-3 border border-neutral-300 text-xs tracking-wider uppercase focus:border-black focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => advanceOrderStage(order)}
                          className="h-11 w-full bg-black text-white text-[11px] uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>AVANÇAR ETAPA</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredOrders.length === 0 && (
                    <div className="border border-neutral-200 p-8 text-center text-xs text-neutral-500">
                      Nenhum pedido registrado no banco para o filtro atual.
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'catalog' && (
              <div className="space-y-6">
                <section className="border border-black bg-[#FAF9F6] p-4 sm:p-6">
                  <h2 className="text-xs uppercase tracking-[0.22em] font-medium mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    <span>CADASTRAR NOVA PEÇA NO MONGODB</span>
                  </h2>

                  <form onSubmit={handleAddPiece} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="NOME DA PEÇA"
                      value={newPieceName}
                      onChange={(e) => setNewPieceName(e.target.value)}
                      className="h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                    />

                    <input
                      type="text"
                      placeholder="FIO (EX: ALGODÃO EGÍPCIO)"
                      value={newPieceYarn}
                      onChange={(e) => setNewPieceYarn(e.target.value)}
                      className="h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                    />

                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="PREÇO (R$)"
                      value={newPiecePrice}
                      onChange={(e) => setNewPiecePrice(e.target.value)}
                      className="h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                    />

                    <select
                      aria-label="Foto da peça"
                      value={newPieceImage}
                      onChange={(e) => setNewPieceImage(e.target.value)}
                      className="h-11 px-3 bg-white border border-neutral-300 text-xs focus:border-black focus:outline-none"
                    >
                      {LOCAL_IMAGES.map((img) => (
                        <option key={img.value} value={img.value}>
                          {img.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      disabled={saving}
                      className="h-11 bg-black text-white text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition-colors disabled:opacity-60"
                    >
                      {saving ? 'SALVANDO...' : '+ PUBLICAR'}
                    </button>
                  </form>
                </section>

                <section className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-xs uppercase tracking-[0.2em] font-medium">
                      PEÇAS NO BANCO ({filteredProducts.length})
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="Filtrar peça ou fio..."
                        className="w-full h-10 pl-9 pr-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="border border-neutral-200 bg-white p-3.5 flex gap-3.5 items-center"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-16 h-20 object-cover bg-[#F5F4F0] shrink-0 border border-neutral-200"
                        />

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] truncate">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                            {product.yarn} • {product.craftingDays}d
                          </p>
                          <p className="text-xs font-medium mt-1">
                            R$ {product.price.toLocaleString('pt-BR')}
                          </p>

                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => toggleProductFreeShipping(product.id, product.freeShipping)}
                              className={`px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] border ${
                                product.freeShipping
                                  ? 'bg-black text-white border-black'
                                  : 'bg-white text-neutral-600 border-neutral-300'
                              }`}
                            >
                              {product.freeShipping ? 'FRETE GRÁTIS: SIM' : 'FRETE GRÁTIS: NÃO'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeletePiece(product.id, product.name)}
                              aria-label={`Excluir ${product.name}`}
                              className="p-1.5 text-neutral-500 hover:text-red-700 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <section className="border border-black p-5 sm:p-6 space-y-4">
                  <h2 className="text-xs uppercase tracking-[0.22em] font-semibold">
                    REGRAS DE ENVIO & PRAZO (MONGODB)
                  </h2>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite">
                      VALOR MÍNIMO PARA FRETE GRÁTIS (R$)
                    </label>
                    <input
                      type="number"
                      value={freeShippingMin}
                      onChange={(e) => setFreeShippingMin(Math.max(0, Number(e.target.value)))}
                      className="w-full h-11 px-3 border border-black text-sm font-medium focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-prada-graphite">
                      PRAZO PADRÃO DE CONFECÇÃO (DIAS ÚTEIS)
                    </label>
                    <input
                      type="number"
                      value={defaultCraftingDays}
                      onChange={(e) => setDefaultCraftingDays(Math.max(1, Number(e.target.value)))}
                      className="w-full h-11 px-3 border border-neutral-300 text-sm focus:border-black focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveSettings}
                    className="h-11 w-full bg-black text-white text-[11px] uppercase tracking-[0.2em] hover:bg-neutral-800 transition-colors disabled:opacity-60"
                  >
                    {saving ? 'SALVANDO...' : 'SALVAR REGRAS NO BANCO'}
                  </button>
                </section>

                <section className="border border-neutral-200 bg-[#FAF9F6] p-5 sm:p-6 space-y-4">
                  <h2 className="text-xs uppercase tracking-[0.22em] font-semibold">
                    INTEGRAÇÕES ATIVAS
                  </h2>

                  <div className="border border-neutral-200 bg-white p-4 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                      MERCADO LIVRE API
                    </p>
                    <p className="text-[11px] text-neutral-600">{mlSyncStatus}</p>
                  </div>

                  <div className="border border-neutral-200 bg-white p-4 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                      NF-E GOV.BR / SEFAZ
                    </p>
                    <p className="text-[11px] text-neutral-600">
                      Webhook configurado em /api/webhooks/nfe
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSyncMercadoLivre}
                    className="h-11 w-full border border-black bg-white text-black text-[11px] uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors disabled:opacity-60"
                  >
                    REGISTRAR SINCRONIZAÇÃO NO BANCO
                  </button>
                </section>
              </div>
            )}
          </>
        )}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-black grid grid-cols-4 h-16">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] transition-colors ${
                active ? 'bg-black text-white font-semibold' : 'text-neutral-600'
              }`}
            >
              {item.icon}
              <span>{item.label.split(' ')[0]}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`absolute top-1.5 right-3 sm:right-6 px-1 text-[8px] ${
                    active ? 'bg-white text-black' : 'bg-black text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}