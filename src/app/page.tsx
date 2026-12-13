'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATALOG_PRODUCTS, CrochetProduct } from '@/lib/catalogData';
import { ShoppingBag, User, Heart, X, ShieldCheck, Sparkles, Truck, ChevronDown, LogOut } from 'lucide-react';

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

export default function HomePage() {
  const router = useRouter();
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<CrochetProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState('Cru Natural');
  const [customMeasures, setCustomMeasures] = useState({ bust: '', waist: '', hips: '' });
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  // Cálculo de Frete Grátis
  const [cep, setCep] = useState('');
  const [shippingInfo, setShippingInfo] = useState<any>(null);
  const [checkingShipping, setCheckingShipping] = useState(false);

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

  const FREE_SHIPPING_GOAL = 2500;
  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const hasFreeItem = cart.some((item) => item.product.freeShipping);
  const unlockedFreeShipping = subtotal >= FREE_SHIPPING_GOAL || hasFreeItem;
  const missingForFree = Math.max(0, FREE_SHIPPING_GOAL - subtotal);

  function toggleWishlist(id: string) {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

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

  // Exibe apenas o primeiro nome real cadastrado (nunca o prefixo bruto do e-mail)
  const rawName = (sessionUser?.name || '').trim();
  const emailPrefix = (sessionUser?.email || '').split('@')[0].toLowerCase();
  const isEmailPrefix = !rawName || rawName.toLowerCase() === emailPrefix || rawName.includes('@');
  const firstName = isEmailPrefix ? 'MINHA CONTA' : rawName.split(/\s+/)[0].toUpperCase();

  const accountLabel = sessionUser?.role === 'admin' ? 'ADMIN' : firstName;

  return (
    <div className="min-h-screen bg-white text-prada-black flex flex-col">
      {/* Barra Superior Minimalista */}
      <div className="bg-prada-black text-white text-[10px] tracking-[0.22em] uppercase text-center py-2 px-4">
        FRETE GRÁTIS EM COMPRAS ACIMA DE R$ 2.500 • PASSAPORTE DIGITAL DE AUTENTICIDADE INCLUSO
      </div>

      {/* Header Estilo Prada */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-prada-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <nav className="hidden md:flex items-center gap-6 text-[11px] uppercase tracking-[0.18em]">
            <a href="#colecao" className="hover:opacity-60">Novidades</a>
            <a href="#colecao" className="hover:opacity-60">Coleções</a>
            <a href="#sob-encomenda" className="hover:opacity-60">Sob Encomenda</a>
            <Link href="/legal" className="hover:opacity-60">Ateliê & Termos</Link>
          </nav>

          <Link href="/" className="font-serif text-xl md:text-2xl tracking-[0.32em] uppercase">
            BYFABIA
          </Link>

          <div className="flex items-center gap-4 md:gap-5">
            <Link href={accountHref} title="Área do Cliente" className="hover:opacity-60">
              <User className="w-4 h-4 stroke-[1.5]" />
            </Link>
            {sessionUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="text-[10px] uppercase tracking-[0.18em] bg-black text-white border border-black px-3 py-1.5 hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                >
                  <span>{accountLabel}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-black shadow-lg z-50">
                    <Link
                      href={accountHref}
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-3 text-[10px] uppercase tracking-[0.18em] text-black hover:bg-prada-cream border-b border-prada-border"
                    >
                      {sessionUser.role === 'admin' ? 'Painel Admin' : 'Meu Perfil & Endereço'}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-3 text-[10px] uppercase tracking-[0.18em] text-red-700 hover:bg-prada-cream flex items-center gap-2"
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
                className="text-[10px] uppercase tracking-[0.18em] border border-black px-2.5 py-1 hover:bg-black hover:text-white transition-colors"
              >
                Entrar
              </Link>
            )}
            <button onClick={() => setCartOpen(true)} className="relative hover:opacity-60">
              <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-black text-white text-[9px] w-4 h-4 flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Editorial */}
      <section className="relative w-full h-[78vh] bg-neutral-900 text-white overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=2000&auto=format&fit=crop"
          alt="Coleção Ateliê BYFABIA"
          className="w-full h-full object-cover object-center brightness-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
        <div className="absolute bottom-12 left-6 md:left-14 max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.25em] text-neutral-300 mb-2">
            COLEÇÃO ATELIÊ Nº 01
          </p>
          <h1 className="font-serif text-3xl md:text-5xl tracking-[0.12em] leading-tight mb-6">
            O CROCHÊ SOB A ÓTICA DA ALTA-COSTURA
          </h1>
          <a
            href="#colecao"
            className="inline-block border border-white bg-black/50 backdrop-blur-sm px-6 py-3.5 text-xs uppercase tracking-[0.22em] hover:bg-white hover:text-black transition-colors"
          >
            DESCOBRIR A COLEÇÃO →
          </a>
        </div>
      </section>

      {/* Vitrine de Peças */}
      <section id="colecao" className="max-w-7xl mx-auto w-full px-4 md:px-8 py-16">
        <div className="flex items-center justify-between mb-8 border-b border-prada-border pb-4">
          <h2 className="text-xs uppercase tracking-[0.25em] font-medium">PEÇAS EM DESTAQUE</h2>
          <span className="text-[11px] text-prada-graphite tracking-[0.15em]">
            {CATALOG_PRODUCTS.length} CRIAÇÕES EXCLUSIVAS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {CATALOG_PRODUCTS.map((product) => {
            const isFav = wishlist.includes(product.id);
            return (
              <div key={product.id} className="group flex flex-col">
                <div className="relative aspect-[3/4] bg-prada-cream overflow-hidden mb-3 border border-prada-border">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className="absolute top-3 right-3 bg-white/90 p-2 hover:bg-black hover:text-white transition-colors"
                    title="Salvar nos gostos"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-black' : ''}`} />
                  </button>
                  {product.freeShipping && (
                    <span className="absolute bottom-3 left-3 bg-black text-white text-[9px] uppercase tracking-[0.2em] px-2.5 py-1">
                      FRETE GRÁTIS
                    </span>
                  )}
                </div>

                <h3 className="text-xs uppercase tracking-[0.18em] font-medium">{product.name}</h3>
                <p className="text-[11px] text-prada-graphite mt-0.5">{product.yarn}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs font-medium tracking-wider">
                    R$ {product.price.toLocaleString('pt-BR')}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedProduct(product);
                      setSelectedSize(product.sizes[0]);
                      setSelectedColor(product.colors[0]);
                    }}
                    className="text-[10px] uppercase tracking-[0.2em] border border-black px-3 py-1.5 hover:bg-black hover:text-white transition-colors"
                  >
                    SELECIONAR
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Diferenciais Luxo Silencioso */}
      <section id="sob-encomenda" className="bg-prada-cream border-y border-prada-border py-14 px-4 md:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border border-prada-border bg-white p-6">
            <ShieldCheck className="w-5 h-5 mb-3 stroke-[1.5]" />
            <h3 className="text-xs uppercase tracking-[0.2em] font-medium mb-2">PASSAPORTE DIGITAL</h3>
            <p className="text-xs text-prada-graphite leading-relaxed">
              Cada peça recebe certificado digital único com registro do fio, artesã responsável e número de série.
            </p>
          </div>
          <div className="border border-prada-border bg-white p-6">
            <Sparkles className="w-5 h-5 mb-3 stroke-[1.5]" />
            <h3 className="text-xs uppercase tracking-[0.2em] font-medium mb-2">LINHA DO TEMPO ATELIÊ</h3>
            <p className="text-xs text-prada-graphite leading-relaxed">
              Acompanhe no seu perfil cada etapa manual: da seleção dos fios egípcios à revisão final.
            </p>
          </div>
          <div className="border border-prada-border bg-white p-6">
            <Truck className="w-5 h-5 mb-3 stroke-[1.5]" />
            <h3 className="text-xs uppercase tracking-[0.2em] font-medium mb-2">NOTA FISCAL & ENVIO SEGURADO</h3>
            <p className="text-xs text-prada-graphite leading-relaxed">
              Emissão automática de NF-e autenticada junto à SEFAZ/Gov.br e frete grátis acima de R$ 2.500.
            </p>
          </div>
        </div>
      </section>

      {/* Modal de Detalhes da Peça + Guia de Preservação + Sob Medida */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 relative">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-5 right-5 p-1 hover:opacity-60"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-[10px] uppercase tracking-[0.22em] text-prada-graphite">
              {selectedProduct.collection} • CONFECÇÃO EM {selectedProduct.craftingDays} DIAS ÚTEIS
            </p>
            <h2 className="font-serif text-2xl tracking-[0.15em] mt-1">{selectedProduct.name}</h2>
            <p className="text-sm font-medium mt-2">R$ {selectedProduct.price.toLocaleString('pt-BR')}</p>
            <p className="text-xs text-prada-graphite mt-3 leading-relaxed">{selectedProduct.description}</p>

            {/* Cor */}
            <div className="mt-5">
              <label className="block text-[10px] uppercase tracking-[0.2em] mb-2">COR DO FIO</label>
              <div className="flex gap-2">
                {selectedProduct.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    className={`px-3 py-2 text-xs border ${selectedColor === c ? 'border-black bg-black text-white' : 'border-prada-border'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Tamanho ou Sob Medida */}
            <div className="mt-5">
              <label className="block text-[10px] uppercase tracking-[0.2em] mb-2">TAMANHO</label>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`px-3 py-2 text-xs border ${selectedSize === s ? 'border-black bg-black text-white' : 'border-prada-border'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {selectedSize === 'SOB MEDIDA' && (
              <div className="mt-4 bg-prada-cream p-4 border border-prada-border grid grid-cols-3 gap-3">
                <input
                  type="number"
                  placeholder="BUSTO (CM)"
                  value={customMeasures.bust}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, bust: e.target.value })}
                  className="border border-prada-border bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="CINTURA (CM)"
                  value={customMeasures.waist}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, waist: e.target.value })}
                  className="border border-prada-border bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="QUADRIL (CM)"
                  value={customMeasures.hips}
                  onChange={(e) => setCustomMeasures({ ...customMeasures, hips: e.target.value })}
                  className="border border-prada-border bg-white px-2.5 py-2 text-xs"
                />
              </div>
            )}

            {/* Guia Interativo de Preservação */}
            <div className="mt-6 border-t border-prada-border pt-4">
              <h4 className="text-[10px] uppercase tracking-[0.2em] font-semibold mb-2">
                GUIA DE PRESERVAÇÃO & LAVAGEM (COBERTURA DE GARANTIA)
              </h4>
              <ul className="text-[11px] text-prada-graphite space-y-1 list-disc pl-4">
                {selectedProduct.careGuide.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => addToCart(selectedProduct)}
              className="w-full h-12 bg-black text-white text-xs uppercase tracking-[0.22em] mt-6 hover:bg-neutral-800 transition-colors"
            >
              ADICIONAR À SACOLA
            </button>
          </div>
        </div>
      )}

      {/* Sacola Lateral (Drawer) com Barra de Frete Grátis */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 border-l border-black">
            <div>
              <div className="flex items-center justify-between border-b border-prada-border pb-4">
                <h2 className="text-xs uppercase tracking-[0.25em] font-medium">SACOLA ({cart.length})</h2>
                <button onClick={() => setCartOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Barra Dinâmica de Frete Grátis */}
              <div className="bg-prada-cream border border-prada-border p-3.5 mt-4">
                <p className="text-[11px] uppercase tracking-[0.14em] text-center">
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

              {/* Itens */}
              <div className="mt-4 space-y-4 max-h-[42vh] overflow-y-auto">
                {cart.length === 0 ? (
                  <p className="text-xs text-prada-graphite py-8 text-center">Sua sacola está vazia.</p>
                ) : (
                  cart.map((item, i) => (
                    <div key={i} className="flex justify-between border-b border-prada-border pb-3 text-xs">
                      <div>
                        <p className="font-medium tracking-wider">{item.product.name}</p>
                        <p className="text-[11px] text-prada-graphite">
                          {item.color} • {item.size}
                        </p>
                      </div>
                      <p className="font-medium">R$ {item.product.price.toLocaleString('pt-BR')}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Rodapé Sacola: Cálculo CEP + Checkout */}
            <div className="border-t border-prada-border pt-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="CALCULAR CEP"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  className="flex-1 h-10 px-3 border border-prada-border text-xs tracking-widest"
                />
                <button
                  onClick={calculateShipping}
                  disabled={checkingShipping}
                  className="px-4 h-10 border border-black text-[10px] uppercase tracking-[0.2em] hover:bg-black hover:text-white"
                >
                  {checkingShipping ? '...' : 'CALCULAR'}
                </button>
              </div>

              {shippingInfo && !shippingInfo.error && (
                <p className="text-[11px] text-prada-graphite">
                  {shippingInfo.carrier}:{' '}
                  <strong className="text-black">
                    {shippingInfo.isFreeShipping ? 'GRÁTIS' : `R$ ${shippingInfo.shippingCost}`}
                  </strong>{' '}
                  ({shippingInfo.estimatedDeliveryDays} dias úteis após confecção)
                </p>
              )}

              <div className="flex justify-between text-xs font-medium uppercase tracking-widest pt-2">
                <span>SUBTOTAL</span>
                <span>R$ {subtotal.toLocaleString('pt-BR')}</span>
              </div>

              <Link
                href="/perfil"
                onClick={() => setCartOpen(false)}
                className="block w-full h-12 bg-black text-white text-xs uppercase tracking-[0.22em] flex items-center justify-center hover:bg-neutral-800"
              >
                FINALIZAR COMPRA (MERCADO LIVRE & NF-E)
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Rodapé Legal (Decreto E-commerce + CDC + LGPD) */}
      <footer className="border-t border-prada-border bg-white py-10 px-4 md:px-8 text-[11px] text-prada-graphite">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
          <div>
            <p className="font-serif text-black text-sm tracking-[0.28em] mb-2">BYFABIA</p>
            <p>BYFABIA ATELIÊ DE ALTA COSTURA LTDA • CNPJ: 00.000.000/0001-00</p>
            <p>Atendimento & Suporte: pd.hsantos24@gmail.com</p>
          </div>
          <div className="flex flex-wrap gap-6 uppercase tracking-[0.15em] text-[10px] text-black">
            <Link href="/legal" className="hover:underline">Trocas e Devoluções (7 Dias Úteis)</Link>
            <Link href="/legal" className="hover:underline">Política de Privacidade (LGPD)</Link>
            <Link href="/legal" className="hover:underline">Termos de Uso & Garantia</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}