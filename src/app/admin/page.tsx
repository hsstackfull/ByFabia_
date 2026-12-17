'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Pencil,
  Upload,
  FolderPlus,
  Tag,
  X,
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

type AdminProduct = CrochetProduct & { category?: string };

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

const PRESET_IMAGES = [
  { label: 'Foto Acervo 01', value: '/images/peca-1.jpeg' },
  { label: 'Foto Acervo 02', value: '/images/peca-2.jpeg' },
  { label: 'Foto Acervo 03', value: '/images/peca-3.jpeg' },
  { label: 'Foto Acervo 04', value: '/images/peca-4.jpeg' },
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);

  // Catálogos (Coleções) e Opções (Vestido, Conjunto, etc.)
  const [collections, setCollections] = useState<string[]>([
    'Coleção Ateliê Nº 01',
    'Edição Editorial',
    'Sob Medida Exclusivo',
  ]);
  const [categories, setCategories] = useState<string[]>([
    'Vestido',
    'Conjunto',
    'Top',
    'Saia',
    'Cardigã',
    'Acessório',
  ]);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Filtros
  const [orderSearch, setOrderSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'TODAS' | OrderStage>('TODAS');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('TODAS');

  // Cadastro de Nova Peça
  const [newPieceName, setNewPieceName] = useState('');
  const [newPieceCollection, setNewPieceCollection] = useState('Coleção Ateliê Nº 01');
  const [newPieceCategory, setNewPieceCategory] = useState('Vestido');
  const [newPieceYarn, setNewPieceYarn] = useState('');
  const [newPiecePrice, setNewPiecePrice] = useState('');
  const [newPieceDays, setNewPieceDays] = useState('14');
  const [newPieceImage, setNewPieceImage] = useState('/images/peca-1.jpeg');
  const [newPieceDescription, setNewPieceDescription] = useState('');
  const newFileInputRef = useRef<HTMLInputElement | null>(null);

  // Edição de Peça Existente
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  // Regras
  const [freeShippingMin, setFreeShippingMin] = useState(2500);
  const [defaultCraftingDays, setDefaultCraftingDays] = useState(14);
  const [mlSyncStatus, setMlSyncStatus] = useState('Pronto para sincronizar');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  function notify(msg: string) {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((curr) => (curr === msg ? '' : curr));
    }, 3400);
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
        const defDays = Number(data.settings.defaultCraftingDays ?? 14);
        setDefaultCraftingDays(defDays);
        setNewPieceDays(String(defDays));

        if (Array.isArray(data.settings.collections) && data.settings.collections.length) {
          setCollections(data.settings.collections);
          setNewPieceCollection(data.settings.collections[0]);
        }
        if (Array.isArray(data.settings.categories) && data.settings.categories.length) {
          setCategories(data.settings.categories);
          setNewPieceCategory(data.settings.categories[0]);
        }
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
    return products.filter((p) => {
      const matchesCat =
        catalogCategoryFilter === 'TODAS' ||
        (p.category || 'Vestido').toLowerCase() === catalogCategoryFilter.toLowerCase();
      const q = catalogSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.yarn.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, catalogSearch, catalogCategoryFilter]);

  async function handleSelectNewImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setNewPieceImage(compressed);
      notify('Imagem carregada e pronta para publicar.');
    } catch (err: any) {
      notify(err.message || 'Não foi possível processar a imagem.');
    }
  }

  async function handleSelectEditImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    try {
      const compressed = await compressImageFile(file);
      setEditingProduct({ ...editingProduct, image: compressed });
      notify('Nova imagem selecionada para a peça.');
    } catch (err: any) {
      notify(err.message || 'Não foi possível processar a imagem.');
    }
  }

  async function handleAddCollection(e: React.FormEvent) {
    e.preventDefault();
    const clean = newCollectionName.trim();
    if (!clean) return;
    if (collections.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      notify('Esse catálogo já existe.');
      return;
    }
    const updatedList = [...collections, clean];
    setCollections(updatedList);
    setNewPieceCollection(clean);
    setNewCollectionName('');

    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collections: updatedList }),
      });
      notify(`Catálogo "${clean}" cadastrado no MongoDB.`);
    } catch {
      notify('Erro ao salvar catálogo no banco.');
    }
  }

  async function handleRemoveCollection(item: string) {
    if (collections.length <= 1) {
      notify('Mantenha pelo menos um catálogo ativo.');
      return;
    }
    const updatedList = collections.filter((c) => c !== item);
    setCollections(updatedList);
    if (newPieceCollection === item) setNewPieceCollection(updatedList[0]);

    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collections: updatedList }),
      });
      notify(`Catálogo "${item}" removido.`);
    } catch {
      notify('Erro ao remover catálogo.');
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) return;
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      notify('Essa opção já está cadastrada.');
      return;
    }
    const updatedList = [...categories, clean];
    setCategories(updatedList);
    setNewPieceCategory(clean);
    setNewCategoryName('');

    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: updatedList }),
      });
      notify(`Opção "${clean}" salva no MongoDB.`);
    } catch {
      notify('Erro ao salvar opção no banco.');
    }
  }

  async function handleRemoveCategory(item: string) {
    if (categories.length <= 1) {
      notify('Mantenha pelo menos uma opção ativa.');
      return;
    }
    const updatedList = categories.filter((c) => c !== item);
    setCategories(updatedList);
    if (newPieceCategory === item) setNewPieceCategory(updatedList[0]);

    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: updatedList }),
      });
      notify(`Opção "${item}" removida.`);
    } catch {
      notify('Erro ao remover opção.');
    }
  }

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
          collection: newPieceCollection,
          category: newPieceCategory,
          yarn: newPieceYarn,
          price: numericPrice,
          craftingDays: Number(newPieceDays) || defaultCraftingDays,
          image: newPieceImage,
          description: newPieceDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar peça');

      setProducts((prev) => [data.product, ...prev]);
      setNewPieceName('');
      setNewPieceYarn('');
      setNewPiecePrice('');
      setNewPieceDescription('');
      setNewPieceImage('/images/peca-1.jpeg');
      notify(`Peça "${data.product.name}" salva no banco de dados.`);
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEditedProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;

    setSaving(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingProduct.id,
          name: editingProduct.name,
          collection: editingProduct.collection,
          category: editingProduct.category || 'Vestido',
          yarn: editingProduct.yarn,
          craftingDays: editingProduct.craftingDays,
          price: editingProduct.price,
          freeShipping: editingProduct.freeShipping,
          image: editingProduct.image,
          description: editingProduct.description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao atualizar peça');

      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? data.product : p))
      );
      setEditingProduct(null);
      notify(`Peça "${data.product.name}" atualizada no MongoDB.`);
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
      notify('Frete grátis da peça atualizado no banco.');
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
      label: 'CATÁLOGO',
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
          <Link href="/admin/agentes" className="inline-flex items-center gap-1.5 border border-neutral-300 px-2.5 py-2 text-[9px] uppercase tracking-[0.14em] hover:border-black transition-colors">
            <Sparkles className="h-3.5 w-3.5" /> Agentes IA
          </Link>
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
            {/* ABA 1: VISÃO GERAL */}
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
                      PEÇAS / CATÁLOGOS
                    </span>
                    <p className="font-serif text-xl sm:text-2xl mt-2">
                      {products.length} / {collections.length}
                    </p>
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
                        CATÁLOGOS, OPÇÕES & PEÇAS
                      </p>
                      <h2 className="font-serif text-lg uppercase tracking-[0.12em] mt-1">
                        GERENCIAR VITRINE
                      </h2>
                      <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                        Crie catálogos, opções (Vestido, Conjunto, etc.), adicione fotos e edite peças cadastradas.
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

            {/* ABA 3: CATÁLOGOS, OPÇÕES E PRODUTOS */}
            {activeTab === 'catalog' && (
              <div className="space-y-6">
                {/* Bloco 1: Cadastrar Catálogos e Opções (Vestido, Conjunto, etc.) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="border border-neutral-300 bg-white p-4 sm:p-5 space-y-3">
                    <h2 className="text-xs uppercase tracking-[0.2em] font-semibold flex items-center gap-2">
                      <FolderPlus className="w-4 h-4" />
                      <span>CADASTRAR CATÁLOGOS / COLEÇÕES</span>
                    </h2>

                    <form onSubmit={handleAddCollection} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ex: Coleção Verão 2027"
                        value={newCollectionName}
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        className="flex-1 h-11 px-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-11 px-4 bg-black text-white text-[10px] uppercase tracking-[0.18em] hover:bg-neutral-800 shrink-0"
                      >
                        + CRIAR
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {collections.map((col) => (
                        <span
                          key={col}
                          className="inline-flex items-center gap-1.5 border border-neutral-300 bg-[#FAF9F6] px-2.5 py-1 text-[10px] tracking-wider"
                        >
                          <span>{col}</span>
                          {collections.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCollection(col)}
                              aria-label={`Remover catálogo ${col}`}
                              className="text-neutral-500 hover:text-black"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </section>

                  <section className="border border-neutral-300 bg-white p-4 sm:p-5 space-y-3">
                    <h2 className="text-xs uppercase tracking-[0.2em] font-semibold flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      <span>CADASTRAR OPÇÕES (VESTIDO, CONJUNTO, ETC.)</span>
                    </h2>

                    <form onSubmit={handleAddCategory} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ex: Vestido, Conjunto, Saia..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="flex-1 h-11 px-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-11 px-4 bg-black text-white text-[10px] uppercase tracking-[0.18em] hover:bg-neutral-800 shrink-0"
                      >
                        + OPÇÃO
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 border border-neutral-300 bg-[#FAF9F6] px-2.5 py-1 text-[10px] uppercase tracking-wider"
                        >
                          <span>{cat}</span>
                          {categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(cat)}
                              aria-label={`Remover opção ${cat}`}
                              className="text-neutral-500 hover:text-black"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Bloco 2: Cadastrar Novo Produto com Imagem */}
                <section className="border border-black bg-[#FAF9F6] p-4 sm:p-6">
                  <h2 className="text-xs uppercase tracking-[0.22em] font-semibold mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    <span>CADASTRAR NOVA PEÇA NO MONGODB</span>
                  </h2>

                  <form onSubmit={handleAddPiece} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          NOME DA PEÇA *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="EX: VESTIDO AURORA"
                          value={newPieceName}
                          onChange={(e) => setNewPieceName(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          CATÁLOGO / COLEÇÃO
                        </label>
                        <select
                          value={newPieceCollection}
                          onChange={(e) => setNewPieceCollection(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs focus:border-black focus:outline-none"
                        >
                          {collections.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          OPÇÃO / TIPO DE PEÇA
                        </label>
                        <select
                          value={newPieceCategory}
                          onChange={(e) => setNewPieceCategory(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs focus:border-black focus:outline-none"
                        >
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          COMPOSIÇÃO DO FIO
                        </label>
                        <input
                          type="text"
                          placeholder="EX: 100% ALGODÃO EGÍPCIO"
                          value={newPieceYarn}
                          onChange={(e) => setNewPieceYarn(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          PREÇO (R$) *
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          placeholder="2490"
                          value={newPiecePrice}
                          onChange={(e) => setNewPiecePrice(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs tracking-wider focus:border-black focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                          PRAZO CONFECÇÃO (DIAS)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={newPieceDays}
                          onChange={(e) => setNewPieceDays(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-neutral-300 text-xs focus:border-black focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Seletor + Upload de Imagem da Peça */}
                    <div className="border border-neutral-300 bg-white p-3.5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                      <img
                        src={newPieceImage || '/images/peca-1.jpeg'}
                        alt="Pré-visualização da peça"
                        className="w-20 h-24 object-cover border border-neutral-300 bg-[#F5F4F0] shrink-0"
                      />

                      <div className="flex-1 w-full space-y-2.5">
                        <p className="text-[10px] uppercase tracking-[0.18em] font-semibold">
                          IMAGEM DA PEÇA
                        </p>

                        <div className="flex flex-wrap gap-2">
                          <input
                            ref={newFileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleSelectNewImageFile}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => newFileInputRef.current?.click()}
                            className="h-10 px-3.5 bg-black text-white text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-neutral-800"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>ENVIAR FOTO DO CELULAR / PC</span>
                          </button>

                          <select
                            aria-label="Escolher foto do acervo"
                            value={
                              PRESET_IMAGES.some((p) => p.value === newPieceImage)
                                ? newPieceImage
                                : ''
                            }
                            onChange={(e) => {
                              if (e.target.value) setNewPieceImage(e.target.value);
                            }}
                            className="h-10 px-3 border border-neutral-300 bg-white text-[10px] uppercase tracking-[0.14em]"
                          >
                            <option value="">USAR FOTO DO ACERVO...</option>
                            {PRESET_IMAGES.map((img) => (
                              <option key={img.value} value={img.value}>
                                {img.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <input
                          type="text"
                          value={newPieceImage.startsWith('data:') ? '' : newPieceImage}
                          onChange={(e) => setNewPieceImage(e.target.value)}
                          placeholder="Ou cole o link (URL) da imagem..."
                          className="w-full h-9 px-3 border border-neutral-200 text-[11px] focus:border-black focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="h-12 w-full sm:w-auto sm:px-8 bg-black text-white text-[11px] uppercase tracking-[0.22em] font-medium hover:bg-neutral-800 transition-colors disabled:opacity-60"
                    >
                      {saving ? 'SALVANDO NO BANCO...' : '+ PUBLICAR PEÇA NO CATÁLOGO'}
                    </button>
                  </form>
                </section>

                {/* Bloco 3: Produtos Cadastrados com Filtro e Edição */}
                <section className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-xs uppercase tracking-[0.2em] font-semibold">
                      PRODUTOS CADASTRADOS ({filteredProducts.length})
                    </h3>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="Buscar peça, catálogo ou fio..."
                        className="w-full h-10 pl-9 pr-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Filtro rápido por Opção (Vestido, Conjunto, etc.) */}
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {(['TODAS', ...categories] as string[]).map((cat) => {
                      const active = catalogCategoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCatalogCategoryFilter(cat)}
                          className={`h-8 px-3 text-[10px] uppercase tracking-[0.16em] border whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-neutral-700 border-neutral-200 hover:border-black'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="border border-neutral-300 bg-white p-3.5 flex gap-3.5 items-start"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-20 h-24 object-cover bg-[#F5F4F0] shrink-0 border border-neutral-200"
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] uppercase tracking-[0.15em] bg-[#FAF9F6] border border-neutral-300 px-1.5 py-0.5">
                              {product.category || 'Vestido'}
                            </span>
                            <span className="text-[9px] tracking-wider text-neutral-500 truncate">
                              {product.collection}
                            </span>
                          </div>

                          <p className="text-xs font-semibold uppercase tracking-[0.12em] truncate mt-1">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                            {product.yarn} • {product.craftingDays}d
                          </p>
                          <p className="text-xs font-semibold mt-1">
                            R$ {product.price.toLocaleString('pt-BR')}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-2.5">
                            <button
                              type="button"
                              onClick={() => setEditingProduct({ ...product })}
                              className="h-8 px-3 bg-black text-white text-[9px] uppercase tracking-[0.16em] inline-flex items-center gap-1 hover:bg-neutral-800"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>EDITAR</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleProductFreeShipping(product.id, product.freeShipping)}
                              className={`h-8 px-2.5 text-[9px] uppercase tracking-[0.14em] border ${
                                product.freeShipping
                                  ? 'bg-[#FAF9F6] text-black border-black font-medium'
                                  : 'bg-white text-neutral-500 border-neutral-300'
                              }`}
                            >
                              {product.freeShipping ? 'FRETE GRÁTIS' : 'FRETE NORMAL'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeletePiece(product.id, product.name)}
                              aria-label={`Excluir ${product.name}`}
                              className="h-8 px-2 text-neutral-500 hover:text-red-700 transition-colors"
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

      {/* MODAL DE EDIÇÃO DE PRODUTO CADASTRADO */}
      {editingProduct && (
        <div
          onClick={() => setEditingProduct(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-black border-t sm:border border-black w-full max-w-xl max-h-[92dvh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="font-serif text-sm sm:text-base tracking-[0.18em] uppercase">
                EDITAR PRODUTO
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 hover:opacity-60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditedProduct}
              className="p-5 overflow-y-auto space-y-4 text-xs"
            >
              <div className="flex gap-4 items-center border border-neutral-200 bg-[#FAF9F6] p-3">
                <img
                  src={editingProduct.image}
                  alt={editingProduct.name}
                  className="w-16 h-20 object-cover border border-neutral-300 shrink-0"
                />
                <div className="space-y-2 flex-1">
                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSelectEditImageFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    className="h-9 px-3 bg-black text-white text-[10px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>TROCAR FOTO</span>
                  </button>
                  <input
                    type="text"
                    value={editingProduct.image.startsWith('data:') ? '' : editingProduct.image}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, image: e.target.value })
                    }
                    placeholder="Ou informe a URL da imagem..."
                    className="w-full h-8 px-2.5 bg-white border border-neutral-300 text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    NOME DA PEÇA
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-neutral-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    PREÇO (R$)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                    className="w-full h-11 px-3 border border-neutral-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    CATÁLOGO / COLEÇÃO
                  </label>
                  <select
                    value={editingProduct.collection}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, collection: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-neutral-300 bg-white"
                  >
                    {[...new Set([editingProduct.collection, ...collections])].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    OPÇÃO / TIPO DE PEÇA
                  </label>
                  <select
                    value={editingProduct.category || 'Vestido'}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-neutral-300 bg-white"
                  >
                    {[...new Set([editingProduct.category || 'Vestido', ...categories])].map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    COMPOSIÇÃO DO FIO
                  </label>
                  <input
                    type="text"
                    value={editingProduct.yarn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, yarn: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-neutral-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-neutral-600">
                    PRAZO CONFECÇÃO (DIAS)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editingProduct.craftingDays}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        craftingDays: Number(e.target.value),
                      })
                    }
                    className="w-full h-11 px-3 border border-neutral-300"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.freeShipping}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, freeShipping: e.target.checked })
                  }
                  className="w-4 h-4 accent-black"
                />
                <span className="text-[11px] uppercase tracking-[0.14em]">
                  PEÇA ELEGÍVEL PARA FRETE GRÁTIS
                </span>
              </label>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-11 bg-black text-white text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 disabled:opacity-60"
                >
                  {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-11 px-4 border border-neutral-300 text-[10px] uppercase tracking-[0.18em] hover:border-black"
                >
                  CANCELAR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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