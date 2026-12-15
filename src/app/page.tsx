'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATALOG_PRODUCTS, CrochetProduct } from '@/lib/catalogData';
import { ShoppingBag, Search, Menu, X, ChevronDown, LogOut } from 'lucide-react';

interface CartItem {
  product: CrochetProduct;
  size: string;
  color: string;
  quantity: number;
  customMeasurements?: { bust: string; waist: string; hips: string };
}

interface SessionUser {
  email: string;
  role: 'admin' | 'customer';
  name: string;
}

const HERO_IMAGE = '/images/hero-banner.jpeg';

export default function HomePage() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);\n  const [cartLoaded, setCartLoaded] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CrochetProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState('Cru Natural');
  const [customMeasures, setCustomMeasures] = useState({ bust: '', waist: '', hips: '' });
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [cep, setCep] = useState('');
  const [shippingInfo, setShippingInfo] = useState<any>(null);
  const [checkingShipping, setCheckingShipping] = useState(false);
  const [storeProducts, setStoreProducts] = useState<CrochetProduct[]>(CATALOG_PRODUCTS);
  const [freeShippingGoal, setFreeShippingGoal] = useState(2500);

  useEffect(() => {\n    try {\n      const saved = localStorage.getItem('byfabia_cart');\n      if (saved) {\n        const parsed = JSON.parse(saved);\n        if (Array.isArray(parsed)) setCart(parsed);\n      }\n    } catch {}\n    setCartLoaded(true);\n  }, []);\n\n  useEffect(() => {\n    if (!cartLoaded) return;\n    try { localStorage.setItem('byfabia_cart', JSON.stringify(cart)); } catch {}\n  }, [cart, cartLoaded]);\n\n  useEffect(() => {
    let active = true;
    async function loadStoreCatalog() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.products) && data.products.length > 0) {
          setStoreProducts(data.products);
        }
        if (active && typeof data.freeShippingMin === 'number') {
          setFreeShippingGoal(data.freeShippingMin);
        }
      } catch {}
    }
    loadStoreCatalog();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        const data = await res.json();
        if (active && data?.authenticated && data?.user) {
          let resolvedUser: SessionUser = data.user;
          try {
            const profRes = await fetch('/api/user/profile', { cache: 'no-store' });
            if (profRes.ok) {
              const profData = await profRes.json();
              if (profData?.profile?.name) {
                resolvedUser = { ...resolvedUser, name: profData.profile.name };
              }
            }
          } catch {}
          setSessionUser(resolvedUser);
        }
      } catch {}
    }
    loadUser();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadStoreCatalog() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.products) && data.products.length > 0) {
          setStoreProducts(data.products);
        }
        if (active && typeof data.freeShippingMin === 'number') {
          setFreeShippingGoal(data.freeShippingMin);
        }
      } catch {}
    }
    loadStoreCatalog();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setSessionUser(null);
    setAccountMenuOpen(false);
    router.refresh();
  }

  const FREE_SHIPPING_GOAL = freeShippingGoal;
  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const hasFreeItem = cart.some((item) => item.product.freeShipping);
  const unlockedFreeShipping = subtotal >= FREE_SHIPPING_GOAL || hasFreeItem;
  const missingForFree = Math.max(0, FREE_SHIPPING_GOAL - subtotal);

  const filteredProducts = searchQuery.trim()
    ? storeProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.yarn.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : storeProducts;

  function addToCart(product: CrochetProduct) {
    setCart((prev) => [
      ...prev,
      {
        product,
        size: selectedSize,
        color: selectedColor,
        quantity: 1,
        customMeasurements: selectedSize === 'SOB MEDIDA' ? customMeasures : undefined,
      },
    ]);
    setSelectedProduct(null);
    setCartOpen(true);
  }

  async function calculateShipping() {
    setCheckingShipping(true);
    try {
      const res = await fetch('/api/shipping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cep, subtotal, hasFreeShippingItem: hasFreeItem }),
      });
      const data = await res.json();
      setShippingInfo(data);
    } finally {
      setCheckingShipping(false);
    }
  }

  const accountHref = sessionUser?.role === 'admin' ? '/admin' : '/perfil';
  const rawName = (sessionUser?.name || '').trim();
  const emailPrefix = (sessionUser?.email || '').split('@')[0].toLowerCase();
  const isEmailPrefix = !rawName || rawName.toLowerCase() === emailPrefix || rawName.includes('@');
  const firstName = isEmailPrefix ? 'MINHA CONTA' : rawName.split(/\s+/)[0].toUpperCase();
  const accountLabel = sessionUser?.role === 'admin' ? 'ADMIN' : firstName;

  return (
    <div className="min-h-screen bg-white text-black flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Abrir menu"
              className="p-1 hover:opacity-60 transition-opacity shrink-0"
            >
              <Menu className="w-5 h-5 stroke-[1.5]" />
            </button>

            {sessionUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="text-[10px] uppercase tracking-[0.18em] text-black hover:opacity-70 flex items-center gap-1 whitespace-nowrap"
                >
                  <span>{accountLabel}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute left-0 mt-2 w-48 bg-white border border-black shadow-md z-50">
                    <Link
                      href={accountHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-3 text-[10px] uppercase tracking-[0.18em] text-black hover:bg-neutral-100 border-b border-neutral-200"
                    >
                      {sessionUser.role === 'admin' ? 'Painel Admin' : 'Meu Perfil & Endereço'}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-3 text-[10px] uppercase tracking-[0.18em] text-red-700 hover:bg-neutral-100 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Encerrar Sessão</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="text-[10px] uppercase tracking-[0.18em] text-black hover:opacity-60 whitespace-nowrap shrink-0"
              >
                Entrar
              </Link>
            )}
          </div>

          <Link
            href="/"
            className="font-serif text-lg sm:text-xl tracking-[0.34em] uppercase text-black shrink-0"
          >
            BYFABIA
          </Link>

          <div className="flex items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Buscar peças"
              className="p-1 hover:opacity-60 transition-opacity"
            >
              <Search className="w-4 h-4 stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Abrir sacola"
              className="relative p-1 hover:opacity-60 transition-opacity"
            >
              <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1.5 bg-black text-white text-[9px] w-4 h-4 flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between sm:justify-center sm:gap-10 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.22em] text-black border-t border-neutral-100">
          <a href="#colecao" className="hover:opacity-60 whitespace-nowrap">NOVIDADES</a>
          <a href="#colecao" className="hover:opacity-60 whitespace-nowrap">COLEÇÕES</a>
          <a href="#sob-encomenda" className="hover:opacity-60 whitespace-nowrap">SOB ENCOMENDA</a>
          <Link href="/legal" className="hover:opacity-60 whitespace-nowrap">ATELIÊ</Link>
        </nav>

        {menuOpen && (
          <div className="bg-white border-t border-neutral-200 px-4 sm:px-6 py-4 flex flex-col gap-3 text-xs uppercase tracking-[0.2em]">
            <a href="#colecao" onClick={() => setMenuOpen(false)} className="hover:opacity-60">Novidades</a>
            <a href="#colecao" onClick={() => setMenuOpen(false)} className="hover:opacity-60">Coleções</a>
            <a href="#sob-encomenda" onClick={() => setMenuOpen(false)} className="hover:opacity-60">Sob Encomenda</a>
            <Link href={accountHref} onClick={() => setMenuOpen(false)} className="hover:opacity-60">
              {sessionUser ? 'Meu Perfil & Endereço' : 'Entrar / Criar Conta'}
            </Link>
            <Link href="/legal" onClick={() => setMenuOpen(false)} className="hover:opacity-60">Ateliê & Termos</Link>
          </div>
        )}

        {searchOpen && (
          <div className="bg-white border-t border-neutral-200 px-4 sm:px-6 py-3">
            <div className="max-w-xl mx-auto flex items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar peça ou fio..."
                className="flex-1 h-10 px-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="p-2 hover:opacity-60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <section className="relative w-full max-w-2xl mx-auto aspect-[4/5] sm:aspect-[3/4] bg-neutral-900 text-white overflow-hidden">
        <img
          src={HERO_IMAGE}
          alt="Coleção Ateliê Nº 01 BYFABIA"
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute bottom-7 left-5 right-5 sm:bottom-10 sm:left-8 sm:right-8">
          <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-200 mb-2">
            COLEÇÃO ATELIÊ Nº 01
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl tracking-[0.06em] leading-[1.12] uppercase mb-5">
            O CROCHÊ SOB A ÓTICA DA ALTA-COSTURA
          </h1>
          <a
            href="#colecao"
            className="inline-flex items-center gap-2 border border-white/80 bg-black/55 backdrop-blur-xs px-5 py-3 text-[10px] sm:text-xs uppercase tracking-[0.22em] hover:bg-white hover:text-black transition-colors"
          >
            <span>DESCOBRIR A COLEÇÃO</span>
            <span>→</span>
          </a>
        </div>
      </section>

      <section id="colecao" className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        <h2 className="text-xs sm:text-sm uppercase tracking-[0.22em] font-medium text-black mb-6">
          PEÇAS EM DESTAQUE
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              onClick={() => {
                setSelectedProduct(product);
                setSelectedSize(product.sizes[0]);
                setSelectedColor(product.colors[0]);
              }}
              className="group flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[3/4] bg-[#F5F4F0] overflow-hidden mb-2.5">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <h3 className="text-[11px] sm:text-xs uppercase tracking-[0.12em] font-medium text-black leading-snug">
                {product.name}
              </h3>
              <p className="text-[11px] text-neutral-500 mt-0.5 leading-snug">
                {product.yarn}
              </p>
              <span className="text-xs text-black mt-1 tracking-wide">
                R$ {product.price.toLocaleString('pt-BR')}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section id="sob-encomenda" className="border-t border-neutral-200 bg-[#FAF9F6] py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="border border-neutral-200 bg-white p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] font-semibold mb-1.5">PASSAPORTE DIGITAL</p>
            <p className="text-neutral-600 leading-relaxed">
              Certificado digital único com registro do fio, execução manual e autenticidade BYFABIA.
            </p>
          </div>
          <div className="border border-neutral-200 bg-white p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] font-semibold mb-1.5">SOB MEDIDA & ATELIÊ</p>
            <p className="text-neutral-600 leading-relaxed">
              Acompanhe cada etapa da confecção artesanal e cadastre suas medidas no seu perfil.
            </p>
          </div>
          <div className="border border-neutral-200 bg-white p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] font-semibold mb-1.5">FRETE GRÁTIS & NF-E</p>
            <p className="text-neutral-600 leading-relaxed">
              Frete grátis em compras acima de R$ 2.500 e emissão de nota fiscal com envio segurado.
            </p>
          </div>
        </div>
      </section>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-black max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-7 relative">
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 p-1 hover:opacity-60"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">
              {selectedProduct.collection} • CONFECÇÃO EM {selectedProduct.craftingDays} DIAS ÚTEIS
            </p>
            <h2 className="font-serif text-xl sm:text-2xl tracking-[0.12em] mt-1">{selectedProduct.name}</h2>
            <p className="text-sm font-medium mt-1.5">R$ {selectedProduct.price.toLocaleString('pt-BR')}</p>
            <p className="text-xs text-neutral-600 mt-3 leading-relaxed">{selectedProduct.description}</p>

            <div className="mt-4">
              <label className="block text-[10px] uppercase tracking-[0.2em] mb-2">COR DO FIO</label>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.colors.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    className={`px-3 py-2 text-xs border ${
                      selectedColor === c ? 'border-black bg-black text-white' : 'border-neutral-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-[10px] uppercase tracking-[0.2em] mb-2">TAMANHO</label>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.sizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`px-3 py-2 text-xs border ${
                      selectedSize === s ? 'border-black bg-black text-white' : 'border-neutral-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {selectedSize === 'SOB MEDIDA' && (
              <div className="mt-4 bg-[#FAF9F6] p-3.5 border border-neutral-200 grid grid-cols-3 gap-2.5">
                <input
                  type="number"
                  placeholder="BUSTO (CM)"
                  value={customMeasures.bust}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, bust: e.target.value })}
                  className="border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="CINTURA (CM)"
                  value={customMeasures.waist}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, waist: e.target.value })}
                  className="border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="QUADRIL (CM)"
                  value={customMeasures.hips}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, hips: e.target.value })}
                  className="border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => addToCart(selectedProduct)}
              className="w-full h-12 bg-black text-white text-xs uppercase tracking-[0.22em] mt-6 hover:bg-neutral-800 transition-colors"
            >
              ADICIONAR À SACOLA
            </button>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-[100dvh] overflow-y-auto flex flex-col justify-between p-5 sm:p-6 border-l border-black">
            <div>
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <h2 className="text-xs uppercase tracking-[0.25em] font-medium">SACOLA ({cart.length})</h2>
                <button type="button" onClick={() => setCartOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-[#FAF9F6] border border-neutral-200 p-3.5 mt-4">
                <p className="text-[10px] uppercase tracking-[0.14em] text-center">
                  {unlockedFreeShipping
                    ? 'FRETE GRÁTIS LIBERADO PARA SEU PEDIDO'
                    : `FALTAM R$ ${missingForFree.toLocaleString('pt-BR')} PARA O FRETE GRÁTIS`}
                </p>
                <div className="w-full h-1.5 bg-neutral-200 mt-2">
                  <div
                    className="h-full bg-black transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_GOAL) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 space-y-3 max-h-[38dvh] overflow-y-auto">
                {cart.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-8 text-center">Sua sacola está vazia.</p>
                ) : (
                  cart.map((item, i) => (
                    <div key={i} className="flex justify-between border-b border-neutral-200 pb-3 text-xs">
                      <div>
                        <p className="font-medium tracking-wider">{item.product.name}</p>
                        <p className="text-[11px] text-neutral-500">
                          {item.color} • {item.size}
                        </p>
                      </div>
                      <p className="font-medium">R$ {item.product.price.toLocaleString('pt-BR')}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-4 mt-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="CALCULAR CEP"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  className="flex-1 min-w-0 h-10 px-3 border border-neutral-300 text-xs tracking-widest"
                />
                <button
                  type="button"
                  onClick={calculateShipping}
                  disabled={checkingShipping}
                  className="px-4 h-10 border border-black text-[10px] uppercase tracking-[0.2em] hover:bg-black hover:text-white"
                >
                  {checkingShipping ? '...' : 'CALCULAR'}
                </button>
              </div>

              {shippingInfo && !shippingInfo.error && (
                <p className="text-[11px] text-neutral-600">
                  {shippingInfo.carrier}:{' '}
                  <strong className="text-black">
                    {shippingInfo.isFreeShipping ? 'GRÁTIS' : `R$ ${shippingInfo.shippingCost}`}
                  </strong>{' '}
                  ({shippingInfo.estimatedDeliveryDays} dias úteis após confecção)
                </p>
              )}

              <div className="flex justify-between text-xs font-medium uppercase tracking-widest pt-1">
                <span>SUBTOTAL</span>
                <span>R$ {subtotal.toLocaleString('pt-BR')}</span>
              </div>

              <Link
                href="/perfil"
                onClick={() => setCartOpen(false)}
                className="w-full h-12 bg-black text-white text-xs uppercase tracking-[0.2em] flex items-center justify-center hover:bg-neutral-800"
              >
                FINALIZAR COMPRA
              </Link>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-neutral-200 bg-white py-10 px-4 sm:px-6 text-[11px] text-neutral-500">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-6">
          <div>
            <p className="font-serif text-black text-sm tracking-[0.28em] mb-2">BYFABIA</p>
            <p>BYFABIA ATELIÊ DE ALTA COSTURA LTDA • CNPJ: 00.000.000/0001-00</p>
            <p>Atendimento & Suporte: pd.hsantos24@gmail.com</p>
          </div>
          <div className="flex flex-wrap gap-6 uppercase tracking-[0.15em] text-[10px] text-black">
            <Link href="/legal" className="hover:underline">Trocas e Devoluções</Link>
            <Link href="/legal" className="hover:underline">Privacidade (LGPD)</Link>
            <Link href="/legal" className="hover:underline">Termos de Uso</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}