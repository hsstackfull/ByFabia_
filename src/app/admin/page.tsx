'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CATALOG_PRODUCTS, CrochetProduct } from '@/lib/catalogData';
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
  const [products, setProducts] = useState<CrochetProduct[]>(CATALOG_PRODUCTS);
  const [orders, setOrders] = useState<AdminOrder[]>([
    {
      id: '#1042',
      client: 'Mariana Costa',
      contact: 'mariana.costa@email.com',
      item: 'Vestido Cálice (Sob Medida)',
      total: 2490,
      stage: 'EM_CONFECCAO',
      nfe: 'EMITIDA',
      trackingCode: '',
      customOrder: true,
    },
    {
      id: '#1041',
      client: 'Clara Mendes',
      contact: 'clara.mendes@email.com',
      item: 'Conjunto Trama Milano (Tam M)',
      total: 3100,
      stage: 'ENVIADO',
      nfe: 'EMITIDA',
      trackingCode: 'BR849201945BY',
      customOrder: false,
    },
  ]);

  // Filtros de encomendas e catálogo
  const [orderSearch, setOrderSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'TODAS' | OrderStage>('TODAS');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Cadastro rápido de nova peça
  const [newPieceName, setNewPieceName] = useState('');
  const [newPieceYarn, setNewPieceYarn] = useState('');
  const [newPiecePrice, setNewPiecePrice] = useState('');
  const [newPieceDays, setNewPieceDays] = useState('12');
  const [newPieceImage, setNewPieceImage] = useState('/images/peca-1.jpeg');

  // Regras & integrações
  const [freeShippingMin, setFreeShippingMin] = useState(2500);
  const [defaultCraftingDays, setDefaultCraftingDays] = useState(14);
  const [mlSyncStatus, setMlSyncStatus] = useState('Sincronizado há 12 min');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  function notify(msg: string) {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((curr) => (curr === msg ? '' : curr));
    }, 3000);
  }

  const totalRevenue = useMemo(
    () => orders.reduce((acc, o) => acc + o.total, 0) + 43330,
    [orders]
  );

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
        o.id.toLowerCase().includes(q) ||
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

  function handleAddPiece(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(newPiecePrice);
    if (!newPieceName.trim() || !numericPrice || numericPrice <= 0) return;

    const created: CrochetProduct = {
      id: `bf-${Date.now()}`,
      slug: newPieceName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-'),
      name: newPieceName.trim().toUpperCase(),
      collection: 'Coleção Ateliê Nº 01',
      yarn: newPieceYarn.trim() || '100% Algodão Egípcio',
      craftingDays: Number(newPieceDays) || defaultCraftingDays,
      price: numericPrice,
      freeShipping: numericPrice >= freeShippingMin,
      colors: ['Cru Natural', 'Preto Profundo'],
      sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
      description: 'Peça artesanal exclusiva BYFABIA confeccionada sob encomenda.',
      careGuide: [
        'Lavar exclusivamente à mão em água fria com sabão neutro.',
        'Secar na horizontal à sombra para preservar a trama.',
      ],
      image: newPieceImage,
    };

    setProducts((prev) => [created, ...prev]);
    setNewPieceName('');
    setNewPieceYarn('');
    setNewPiecePrice('');
    notify(`Peça "${created.name}" adicionada ao catálogo.`);
  }

  function handleDeletePiece(id: string, name: string) {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    notify(`Peça "${name}" removida.`);
  }

  function toggleProductFreeShipping(id: string) {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, freeShipping: !p.freeShipping } : p))
    );
  }

  function advanceOrderStage(orderId: string) {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextIdx = (STAGES.indexOf(o.stage) + 1) % STAGES.length;
        const nextStage = STAGES[nextIdx];
        notify(`Pedido ${orderId} → ${STAGE_LABELS[nextStage]}`);
        return { ...o, stage: nextStage };
      })
    );
  }

  function setOrderStageDirect(orderId: string, nextStage: OrderStage) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stage: nextStage } : o))
    );
    notify(`Pedido ${orderId} atualizado para ${STAGE_LABELS[nextStage]}`);
  }

  function toggleOrderNfe(orderId: string) {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextNfe = o.nfe === 'EMITIDA' ? 'PENDENTE' : 'EMITIDA';
        notify(`NF-e do pedido ${orderId}: ${nextNfe}`);
        return { ...o, nfe: nextNfe };
      })
    );
  }

  function updateOrderTracking(orderId: string, trackingCode: string) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, trackingCode: trackingCode.toUpperCase() } : o))
    );
  }

  function handleSyncMercadoLivre() {
    setMlSyncStatus('Sincronizado agora');
    notify('Catálogo e pedidos sincronizados com Mercado Livre API.');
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
      {/* Cabeçalho fixo limpo */}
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

      {/* Navegação por funções no Desktop */}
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
        {/* Aviso discreto de ação */}
        {feedbackBanner && (
          <div className="border border-black bg-[#FAF9F6] px-4 py-3 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
        )}

        {/* ABA 1: VISÃO GERAL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
                RESUMO OPERACIONAL
              </p>
              <h1 className="font-serif text-xl sm:text-2xl tracking-[0.14em] uppercase mt-1">
                PAINEL DO ATELIÊ
              </h1>
            </div>

            {/* KPIs principais */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="border border-black p-4 sm:p-5 bg-white">
                <span className="text-[10px] uppercase tracking-[0.18em] text-prada-graphite block">
                  FATURAMENTO MÊS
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

            {/* Atalhos rápidos por função */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-neutral-200 bg-[#FAF9F6] p-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-prada-graphite">
                    PRODUÇÃO & ENTREGA
                  </p>
                  <h2 className="font-serif text-lg uppercase tracking-[0.12em] mt-1">
                    ENCOMENDAS EM ANDAMENTO
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                    Avance etapas da confecção, controle NF-e e informe rastreio em poucos toques.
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
                    Cadastre novas criações, defina composição do fio, preço e selo de frete grátis.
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

        {/* ABA 2: ENCOMENDAS */}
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

            {/* Filtro horizontal por etapa (ótimo no celular) */}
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

            {/* Lista de encomendas em cards responsivos */}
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
                          PEDIDO {order.id}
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
                        onClick={() => toggleOrderNfe(order.id)}
                        className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] underline mt-0.5 hover:opacity-70"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>NF-e: {order.nfe}</span>
                      </button>
                    </div>
                  </div>

                  {/* Controles de etapa e rastreio */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                    <select
                      aria-label={`Etapa do pedido ${order.id}`}
                      value={order.stage}
                      onChange={(e) =>
                        setOrderStageDirect(order.id, e.target.value as OrderStage)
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
                        onChange={(e) => updateOrderTracking(order.id, e.target.value)}
                        placeholder="CÓDIGO DE RASTREIO"
                        className="w-full h-11 pl-9 pr-3 border border-neutral-300 text-xs tracking-wider uppercase focus:border-black focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => advanceOrderStage(order.id)}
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
                  Nenhuma encomenda encontrada para o filtro atual.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 3: PEÇAS & CATÁLOGO */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            {/* Formulário de cadastro */}
            <section className="border border-black bg-[#FAF9F6] p-4 sm:p-6">
              <h2 className="text-xs uppercase tracking-[0.22em] font-medium mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <span>CADASTRAR NOVA PEÇA DE CROCHÊ</span>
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
                  className="h-11 bg-black text-white text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition-colors"
                >
                  + PUBLICAR
                </button>
              </form>
            </section>

            {/* Busca e lista de peças */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-xs uppercase tracking-[0.2em] font-medium">
                  PEÇAS ATIVAS ({filteredProducts.length})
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
                          onClick={() => toggleProductFreeShipping(product.id)}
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

        {/* ABA 4: REGRAS & INTEGRAÇÕES */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="border border-black p-5 sm:p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.22em] font-semibold">
                REGRAS DE ENVIO & PRAZO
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
                onClick={() => notify('Regras do ateliê salvas.')}
                className="h-11 w-full bg-black text-white text-[11px] uppercase tracking-[0.2em] hover:bg-neutral-800 transition-colors"
              >
                SALVAR REGRAS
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
                onClick={handleSyncMercadoLivre}
                className="h-11 w-full border border-black bg-white text-black text-[11px] uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors"
              >
                SINCRONIZAR MERCADO LIVRE AGORA
              </button>
            </section>
          </div>
        )}
      </main>

      {/* Barra inferior fixa por funções no celular */}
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