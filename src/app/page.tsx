"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Menu,
  Search,
  ShoppingBag,
  ArrowRight,
  X,
  Plus,
  Minus,
  User,
} from "lucide-react";
import {
  INITIAL_CATALOG,
  FREE_SHIPPING_THRESHOLD,
  ProductItem,
} from "@/lib/catalogData";

interface CartItem {
  product: ProductItem;
  size: string;
  color: string;
  quantity: number;
}

const NAV_ITEMS = [
  "NOVIDADES",
  "COLEÇÕES",
  "SOB ENCOMENDA",
  "ATELIÊ",
] as const;

export default function HomePage() {
  const [activeNav, setActiveNav] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [chosenSize, setChosenSize] = useState<string>("");
  const [chosenColor, setChosenColor] = useState<string>("");
  const [cep, setCep] = useState("");
  const [shippingOptions, setShippingOptions] = useState<
    { id: string; name: string; price: number; days: number }[]
  >([]);

  const featuredProducts = useMemo(() => {
    return INITIAL_CATALOG.filter((item) => {
      const matchesNav = !activeNav || item.category === activeNav;
      const matchesQuery =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.yarnDetails.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesNav && matchesQuery;
    });
  }, [activeNav, searchQuery]);

  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  }, [cart]);

  const totalQty = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.quantity, 0);
  }, [cart]);

  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  function openProduct(product: ProductItem) {
    setSelectedProduct(product);
    setChosenSize(product.sizes[0] || "M");
    setChosenColor(product.colors[0] || "Cru & Preto");
  }

  function addItem(product: ProductItem, size: string, color: string) {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.size === size && i.color === color
      );
      if (idx > -1) {
        const copy = [...prev];
        copy[idx].quantity += 1;
        return copy;
      }
      return [...prev, { product, size, color, quantity: 1 }];
    });
    setSelectedProduct(null);
    setCartOpen(true);
  }

  function changeQty(index: number, delta: number) {
    setCart((prev) => {
      const copy = [...prev];
      const next = copy[index].quantity + delta;
      if (next <= 0) {
        copy.splice(index, 1);
      } else {
        copy[index].quantity = next;
      }
      return copy;
    });
  }

  async function calcShipping() {
    if (cep.replace(/\D/g, "").length !== 8) return;
    const res = await fetch("/api/shipping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cep, subtotal }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.options)) {
      setShippingOptions(data.options);
    }
  }

  function formatPrice(value: number) {
    return `R$ ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="min-h-screen bg-atelier-paper text-atelier-ink">
      {/* Header Principal Minimalista */}
      <header className="sticky top-0 z-30 border-b border-atelier-line bg-atelier-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Menu"
            className="p-1 text-atelier-ink hover:opacity-70"
          >
            <Menu className="h-5 w-5 stroke-[1.5]" />
          </button>

          <Link
            href="/"
            onClick={() => {
              setActiveNav(null);
              setSearchQuery("");
            }}
            className="font-serif text-xl tracking-[0.28em] text-atelier-ink uppercase sm:text-2xl"
          >
            BYFABIA
          </Link>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Buscar"
              className="p-1 text-atelier-ink hover:opacity-70"
            >
              <Search className="h-4 w-4 stroke-[1.5]" />
            </button>

            <Link
              href="/login"
              aria-label="Conta"
              className="p-1 text-atelier-ink hover:opacity-70"
            >
              <User className="h-4 w-4 stroke-[1.5]" />
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              aria-label="Sacola"
              className="relative p-1 text-atelier-ink hover:opacity-70"
            >
              <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
              {totalQty > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-atelier-ink text-[10px] font-medium text-white">
                  {totalQty}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Barra de Navegação Editorial */}
        <nav className="border-t border-atelier-line/70 bg-atelier-paper">
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-6 overflow-x-auto px-4 py-3 sm:gap-10">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item;
              return (
                <button
                  key={item}
                  onClick={() => setActiveNav(isActive ? null : item)}
                  className={`whitespace-nowrap text-[11px] tracking-[0.18em] uppercase transition ${
                    isActive
                      ? "border-b border-atelier-ink pb-0.5 font-semibold text-atelier-ink"
                      : "text-atelier-ink/85 hover:text-atelier-ink"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Barra de Busca Opcional */}
        {searchOpen && (
          <div className="border-t border-atelier-line bg-atelier-bg px-5 py-3">
            <div className="mx-auto flex max-w-6xl items-center gap-3">
              <Search className="h-4 w-4 text-atelier-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar peça ou fio..."
                className="w-full bg-transparent text-xs tracking-wider text-atelier-ink placeholder:text-atelier-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-[11px] tracking-widest text-atelier-muted uppercase"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Full-Bleed */}
      <section className="relative h-[68vh] min-h-[480px] w-full overflow-hidden bg-atelier-ink">
        <img
          src="/images/hero-atelier.jpg"
          alt="Coleção Ateliê Nº 01 — ByFabia"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

        <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-12 text-white sm:px-10 sm:pb-16">
          <span className="text-[11px] tracking-[0.22em] text-white/85 uppercase">
            COLEÇÃO ATELIÊ Nº 01
          </span>
          <h1 className="mt-2 max-w-2xl font-serif text-3xl leading-[1.12] tracking-[0.04em] uppercase sm:text-5xl">
            O CROCHÊ SOB A ÓTICA DA ALTA-COSTURA
          </h1>
          <div className="mt-6">
            <a
              href="#pecas-em-destaque"
              className="inline-flex items-center gap-3 border border-white/80 bg-black/20 px-6 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase backdrop-blur-[2px] transition hover:bg-white hover:text-atelier-ink"
            >
              <span>DESCOBRIR A COLEÇÃO</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Peças em Destaque */}
      <main id="pecas-em-destaque" className="bg-atelier-paper px-5 py-14 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-xs font-medium tracking-[0.22em] text-atelier-ink uppercase">
              PEÇAS EM DESTAQUE
            </h2>
            {activeNav && (
              <button
                onClick={() => setActiveNav(null)}
                className="text-[11px] tracking-[0.16em] text-atelier-muted uppercase underline"
              >
                Mostrar todas
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 sm:gap-y-12">
            {featuredProducts.map((product) => (
              <article
                key={product.id}
                onClick={() => openProduct(product)}
                className="group cursor-pointer"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-atelier-bg">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-3.5 space-y-1">
                  <h3 className="text-[11px] font-semibold tracking-[0.14em] text-atelier-ink uppercase sm:text-xs">
                    {product.name}
                  </h3>
                  <p className="text-[11px] text-atelier-muted sm:text-xs">
                    {product.yarnDetails}
                  </p>
                  <p className="pt-0.5 text-xs font-medium text-atelier-ink sm:text-sm">
                    {formatPrice(product.price)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      {/* Rodapé Editorial */}
      <footer className="border-t border-atelier-line bg-atelier-bg px-6 py-10 text-xs text-atelier-muted">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <span className="font-serif text-sm tracking-[0.25em] text-atelier-ink uppercase">
            BYFABIA
          </span>
          <div className="flex items-center gap-6 text-[11px] tracking-[0.14em] uppercase">
            <Link href="/legal" className="hover:text-atelier-ink">
              ATELIÊ & PRAZOS
            </Link>
            <Link href="/perfil" className="hover:text-atelier-ink">
              MINHA CONTA
            </Link>
            <Link href="/login" className="hover:text-atelier-ink">
              ACESSO
            </Link>
          </div>
          <span className="text-[11px]">© 2026 BYFABIA</span>
        </div>
      </footer>

      {/* Menu Lateral */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/50">
          <div className="flex h-full w-72 flex-col justify-between bg-atelier-paper p-6">
            <div>
              <div className="flex items-center justify-between border-b border-atelier-line pb-4">
                <span className="font-serif text-lg tracking-[0.24em] uppercase">BYFABIA</span>
                <button onClick={() => setDrawerOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6 flex flex-col space-y-4">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setActiveNav(item);
                      setDrawerOpen(false);
                    }}
                    className="text-left text-xs tracking-[0.18em] uppercase hover:underline"
                  >
                    {item}
                  </button>
                ))}
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="pt-4 text-xs tracking-[0.18em] uppercase underline"
                >
                  ENTRAR / ACESSO
                </Link>
              </div>
            </div>
            <p className="text-[11px] text-atelier-muted">Alta-Costura Artesanal</p>
          </div>
        </div>
      )}

      {/* Modal de Detalhes da Peça */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto bg-atelier-paper sm:grid-cols-2">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 bg-white/80 p-1.5 text-atelier-ink"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[3/4] bg-atelier-bg">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-atelier-muted uppercase">
                  {selectedProduct.sku}
                </p>
                <h3 className="mt-1 font-serif text-xl tracking-[0.06em] uppercase">
                  {selectedProduct.name}
                </h3>
                <p className="mt-1 text-xs text-atelier-muted">
                  {selectedProduct.yarnDetails}
                </p>
                <p className="mt-3 text-base font-medium">
                  {formatPrice(selectedProduct.price)}
                </p>
                <p className="mt-4 text-xs leading-relaxed text-atelier-ink/85">
                  {selectedProduct.description}
                </p>

                <div className="mt-5">
                  <p className="text-[11px] tracking-[0.15em] uppercase">Tamanho</p>
                  <div className="mt-2 flex gap-2">
                    {selectedProduct.sizes.map((size) => (
                      <button
                        key={size}
                        onClick={() => setChosenSize(size)}
                        className={`border px-3 py-1.5 text-xs ${
                          chosenSize === size
                            ? "border-atelier-ink bg-atelier-ink text-white"
                            : "border-atelier-line bg-white text-atelier-ink"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] tracking-[0.15em] uppercase">Acabamento</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedProduct.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setChosenColor(color)}
                        className={`border px-3 py-1.5 text-xs ${
                          chosenColor === color
                            ? "border-atelier-ink bg-atelier-ink text-white"
                            : "border-atelier-line bg-white text-atelier-ink"
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => addItem(selectedProduct, chosenSize, chosenColor)}
                className="mt-6 w-full bg-atelier-ink py-3.5 text-xs tracking-[0.2em] text-white uppercase hover:opacity-90"
              >
                ADICIONAR À SACOLA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer da Sacola */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="flex h-full w-full max-w-md flex-col justify-between bg-atelier-paper p-6">
            <div className="overflow-y-auto">
              <div className="flex items-center justify-between border-b border-atelier-line pb-4">
                <span className="text-xs font-semibold tracking-[0.2em] uppercase">
                  SACOLA ({totalQty})
                </span>
                <button onClick={() => setCartOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 border-b border-atelier-line pb-4">
                <p className="text-[11px] tracking-wider uppercase">
                  {freeShippingRemaining === 0
                    ? "FRETE GRÁTIS DESBLOQUEADO"
                    : `FALTA ${formatPrice(freeShippingRemaining)} PARA FRETE GRÁTIS`}
                </p>
                <div className="mt-2 h-1 w-full bg-atelier-line">
                  <div
                    className="h-full bg-atelier-ink transition-all"
                    style={{ width: `${freeShippingPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {cart.length === 0 ? (
                  <p className="py-10 text-center text-xs text-atelier-muted">
                    Sua sacola está vazia.
                  </p>
                ) : (
                  cart.map((item, idx) => (
                    <div
                      key={`${item.product.id}-${item.size}-${item.color}`}
                      className="flex gap-4 border-b border-atelier-line pb-4"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="h-20 w-16 object-cover object-top"
                      />
                      <div className="flex-1">
                        <p className="text-xs font-medium tracking-wider uppercase">
                          {item.product.name}
                        </p>
                        <p className="text-[11px] text-atelier-muted">
                          {item.size} · {item.color}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 border border-atelier-line px-2 py-0.5">
                            <button onClick={() => changeQty(idx, -1)}>
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-xs">{item.quantity}</span>
                            <button onClick={() => changeQty(idx, 1)}>
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-xs font-medium">
                            {formatPrice(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="mt-6 border-t border-atelier-line pt-4">
                  <p className="text-[11px] tracking-[0.15em] uppercase">Calcular Frete</p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      maxLength={9}
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      placeholder="00000-000"
                      className="w-full border border-atelier-line px-3 py-2 text-xs"
                    />
                    <button
                      onClick={calcShipping}
                      className="border border-atelier-ink px-4 py-2 text-xs uppercase"
                    >
                      OK
                    </button>
                  </div>
                  {shippingOptions.map((opt) => (
                    <div
                      key={opt.id}
                      className="mt-2 flex justify-between text-[11px] text-atelier-muted"
                    >
                      <span>{opt.name}</span>
                      <span>{opt.price === 0 ? "GRÁTIS" : formatPrice(opt.price)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-atelier-line pt-4">
                <div className="mb-3 flex justify-between text-xs font-semibold uppercase">
                  <span>SUBTOTAL</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <Link
                  href="/login"
                  className="block w-full bg-atelier-ink py-3.5 text-center text-xs tracking-[0.2em] text-white uppercase"
                >
                  CONTINUAR PARA CHECKOUT
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
