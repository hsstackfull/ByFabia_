"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Sparkles,
  User,
  Search,
  X,
  Plus,
  Minus,
  Truck,
  CheckCircle2,
  ShieldCheck,
  Clock,
  ArrowRight,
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

const CATEGORIES = [
  "Todos",
  "Vestidos",
  "Conjuntos",
  "Saídas de Praia",
  "Tops & Blusas",
  "Bolsas",
] as const;

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [chosenSize, setChosenSize] = useState<string>("");
  const [chosenColor, setChosenColor] = useState<string>("");
  const [cep, setCep] = useState("");
  const [shippingQuote, setShippingQuote] = useState<{
    region: string;
    options: { id: string; name: string; price: number; days: number }[];
  } | null>(null);
  const [loadingCep, setLoadingCep] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  const filteredProducts = useMemo(() => {
    return INITIAL_CATALOG.filter((item) => {
      const matchesCat =
        selectedCategory === "Todos" || item.category === selectedCategory;
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.yarnDetails.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  }, [cart]);

  const totalItems = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.quantity, 0);
  }, [cart]);

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  function openProductModal(product: ProductItem) {
    setSelectedProduct(product);
    setChosenSize(product.sizes[0] || "P");
    setChosenColor(product.colors[0] || "Off-White");
  }

  function addToCart(product: ProductItem, size: string, color: string) {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.size === size && i.color === color
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx].quantity += 1;
        return updated;
      }
      return [...prev, { product, size, color, quantity: 1 }];
    });
    setSelectedProduct(null);
    setCheckoutSuccess(false);
    setCartOpen(true);
  }

  function updateQuantity(index: number, delta: number) {
    setCart((prev) => {
      const updated = [...prev];
      const nextQty = updated[index].quantity + delta;
      if (nextQty <= 0) {
        updated.splice(index, 1);
      } else {
        updated[index].quantity = nextQty;
      }
      return updated;
    });
  }

  async function handleCalculateShipping() {
    if (cep.replace(/\D/g, "").length !== 8) return;
    setLoadingCep(true);
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cep, subtotal }),
      });
      const data = await res.json();
      if (res.ok) {
        setShippingQuote(data);
      }
    } finally {
      setLoadingCep(false);
    }
  }

  function formatBRL(value: number) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Announcement Bar */}
      <div className="bg-sand-900 px-4 py-2 text-center text-xs tracking-widest text-sand-100 uppercase">
        Frete Grátis para todo o Brasil em compras acima de {formatBRL(FREE_SHIPPING_THRESHOLD)} • Feito à mão sob encomenda
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-sand-200 bg-sand-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="font-serif text-2xl tracking-[0.22em] text-sand-900 uppercase">
            ByFabia
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`text-xs tracking-wider uppercase transition ${
                  selectedCategory === cat
                    ? "border-b-2 border-terracotta-500 pb-1 font-semibold text-terracotta-600"
                    : "text-sand-800 hover:text-terracotta-500"
                }`}
              >
                {cat}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-full border border-sand-300 px-3.5 py-1.5 text-xs font-medium text-sand-900 transition hover:border-terracotta-500 hover:text-terracotta-600"
            >
              <User className="h-3.5 w-3.5" />
              <span>Entrar</span>
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              aria-label="Abrir sacola"
              className="relative flex items-center gap-2 rounded-full bg-sand-900 px-4 py-2 text-xs font-medium text-sand-50 transition hover:bg-terracotta-600"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Sacola</span>
              {totalItems > 0 && (
                <span className="ml-0.5 rounded-full bg-terracotta-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Editorial */}
      <section className="relative overflow-hidden border-b border-sand-200 bg-sand-100">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-sand-50 px-3.5 py-1 text-xs tracking-widest text-terracotta-600 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Coleção Resort & Atelier 2026
            </div>
            <h1 className="font-serif text-4xl leading-tight text-sand-900 sm:text-5xl">
              A delicadeza do crochê artesanal elevada à alta moda.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-sand-800">
              Cada peça ByFabia é tecida ponto a ponto com fios nobres de algodão egípcio e pima, unindo caimento impecável, exclusividade e o tempo da arte feita à mão.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#colecao"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-7 py-3.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-terracotta-600"
              >
                Explorar Coleção
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/legal"
                className="inline-flex items-center rounded-full border border-sand-300 bg-sand-50 px-6 py-3.5 text-xs font-medium tracking-wider text-sand-900 uppercase transition hover:border-sand-900"
              >
                Sob Medida & Envios
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-sand-200 bg-sand-200 shadow-lg">
              <img
                src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85"
                alt="Vestido artesanal em crochê ByFabia"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Diferenciais */}
      <section className="border-b border-sand-200 bg-sand-50 py-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-500" />
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-sand-900 uppercase">Produção Artesanal</h3>
              <p className="mt-1 text-xs text-sand-800">Peças tecidas manualmente com acabamento refinado e controle de qualidade individual.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-500" />
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-sand-900 uppercase">Frete Grátis Acima de R$ 399</h3>
              <p className="mt-1 text-xs text-sand-800">Embalagem perfumada e protegida com rastreamento completo para todo o Brasil.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-500" />
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-sand-900 uppercase">Fios Nobres Certificados</h3>
              <p className="mt-1 text-xs text-sand-800">Algodão egípcio mercerizado e fio pima antialérgico que não deformam após o uso.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Vitrine / Catálogo */}
      <main id="colecao" className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-3xl text-sand-900">Peças Exclusivas</h2>
            <p className="mt-1 text-sm text-sand-800">Selecione uma peça para escolher cor, tamanho e detalhes do fio.</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sand-800" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar vestido, saída, fio..."
              className="w-full rounded-full border border-sand-300 bg-white py-2 pr-4 pl-10 text-sm text-sand-900 placeholder:text-sand-800/60 focus:border-terracotta-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Filtros Mobile / Desktop */}
        <div className="mb-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-wider uppercase transition ${
                selectedCategory === cat
                  ? "bg-sand-900 text-sand-50"
                  : "border border-sand-300 bg-white text-sand-800 hover:border-terracotta-500"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid de Produtos */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white transition hover:shadow-md"
            >
              <div
                onClick={() => openProductModal(product)}
                className="relative aspect-[4/5] cursor-pointer overflow-hidden bg-sand-100"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {product.badge && (
                  <span className="absolute top-3 left-3 rounded-full bg-sand-900/90 px-3 py-1 text-[10px] font-semibold tracking-widest text-sand-50 uppercase">
                    {product.badge}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <span className="text-[11px] tracking-widest text-terracotta-600 uppercase">
                    {product.category}
                  </span>
                  <h3
                    onClick={() => openProductModal(product)}
                    className="mt-1 cursor-pointer font-serif text-lg text-sand-900 group-hover:text-terracotta-600"
                  >
                    {product.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-sand-800">
                    {product.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-sand-100 pt-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      {product.originalPrice && (
                        <span className="mr-2 text-xs text-sand-800/60 line-through">
                          {formatBRL(product.originalPrice)}
                        </span>
                      )}
                      <span className="text-lg font-semibold text-sand-900">
                        {formatBRL(product.price)}
                      </span>
                      <p className="text-[11px] text-sand-800">
                        ou 6x de {formatBRL(product.price / 6)} sem juros
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => openProductModal(product)}
                    className="mt-4 w-full rounded-full bg-sand-900 py-2.5 text-xs font-semibold tracking-widest text-sand-50 uppercase transition hover:bg-terracotta-500"
                  >
                    Escolher Tamanho & Cor
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-sand-200 bg-sand-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-sand-800 sm:flex-row sm:px-6 lg:px-8">
          <div className="font-serif text-base tracking-[0.2em] text-sand-900 uppercase">
            ByFabia Atelier
          </div>
          <div className="flex gap-6">
            <Link href="/legal" className="hover:text-terracotta-600">
              Política de Trocas & Prazos
            </Link>
            <Link href="/perfil" className="hover:text-terracotta-600">
              Meus Pedidos
            </Link>
            <Link href="/login" className="hover:text-terracotta-600">
              Acesso Restrito
            </Link>
          </div>
          <p>© 2026 ByFabia. Todos os direitos reservados.</p>
        </div>
      </footer>

      {/* Modal de Produto */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-sand-50 p-6 shadow-2xl sm:p-8">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 rounded-full p-2 text-sand-800 hover:bg-sand-200"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="aspect-[4/5] w-full rounded-xl object-cover"
              />
              <div className="flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-xs tracking-widest text-terracotta-600 uppercase">
                    SKU: {selectedProduct.sku}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl text-sand-900">
                    {selectedProduct.name}
                  </h3>
                  <p className="mt-2 text-xl font-semibold text-sand-900">
                    {formatBRL(selectedProduct.price)}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-sand-800">
                    {selectedProduct.description}
                  </p>
                  <p className="mt-2 text-xs text-sand-800">
                    <strong>Fio:</strong> {selectedProduct.yarnDetails}
                  </p>
                  <p className="mt-1 text-xs text-sand-800">
                    <strong>Prazo artesanal:</strong> {selectedProduct.productionDays} dias úteis
                  </p>

                  <div className="mt-4">
                    <label className="block text-xs font-semibold tracking-wider text-sand-900 uppercase">
                      Tamanho
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedProduct.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setChosenSize(size)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                            chosenSize === size
                              ? "border-terracotta-500 bg-terracotta-500 text-white"
                              : "border-sand-300 bg-white text-sand-900"
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-xs font-semibold tracking-wider text-sand-900 uppercase">
                      Cor do Fio
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedProduct.colors.map((color) => (
                        <button
                          key={color}
                          onClick={() => setChosenColor(color)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                            chosenColor === color
                              ? "border-sand-900 bg-sand-900 text-white"
                              : "border-sand-300 bg-white text-sand-900"
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => addToCart(selectedProduct, chosenSize, chosenColor)}
                  className="w-full rounded-full bg-terracotta-500 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-terracotta-600"
                >
                  Adicionar à Sacola
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer da Sacola */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-sand-50 shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-terracotta-500" />
                <h3 className="font-serif text-lg text-sand-900">Sua Sacola ({totalItems})</h3>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-full p-1.5 text-sand-800 hover:bg-sand-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Barra de Progresso Frete Grátis */}
            <div className="border-b border-sand-200 bg-sand-100 px-6 py-3.5">
              {remainingForFreeShipping === 0 ? (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-sage-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Parabéns! Você desbloqueou Frete Grátis VIP.
                </p>
              ) : (
                <p className="text-xs text-sand-900">
                  Faltam <strong>{formatBRL(remainingForFreeShipping)}</strong> para ganhar{" "}
                  <span className="font-semibold text-terracotta-600">Frete Grátis</span>
                </p>
              )}
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sand-200">
                <div
                  className="h-full rounded-full bg-terracotta-500 transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* Itens */}
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {cart.length === 0 ? (
                <p className="py-12 text-center text-sm text-sand-800">
                  Sua sacola está vazia. Explore nossas peças artesanais.
                </p>
              ) : (
                cart.map((item, index) => (
                  <div
                    key={`${item.product.id}-${item.size}-${item.color}`}
                    className="flex gap-4 rounded-xl border border-sand-200 bg-white p-3.5"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="h-20 w-16 rounded-lg object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h4 className="font-serif text-sm text-sand-900">{item.product.name}</h4>
                        <p className="text-xs text-sand-800">
                          Tam: {item.size} • Cor: {item.color}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 rounded-full border border-sand-300 px-2 py-0.5">
                          <button onClick={() => updateQuantity(index, -1)}>
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-semibold">{item.quantity}</span>
                          <button onClick={() => updateQuantity(index, 1)}>
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-sand-900">
                          {formatBRL(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Simulador de Frete */}
              {cart.length > 0 && (
                <div className="rounded-xl border border-sand-200 bg-white p-4">
                  <label className="block text-xs font-semibold tracking-wider text-sand-900 uppercase">
                    Calcular Entrega (CEP)
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      maxLength={9}
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      placeholder="00000-000"
                      className="w-full rounded-lg border border-sand-300 px-3 py-2 text-xs focus:border-terracotta-500 focus:outline-none"
                    />
                    <button
                      onClick={handleCalculateShipping}
                      disabled={loadingCep}
                      className="rounded-lg bg-sand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-500"
                    >
                      {loadingCep ? "..." : "OK"}
                    </button>
                  </div>
                  {shippingQuote && (
                    <div className="mt-3 space-y-1.5 border-t border-sand-100 pt-2.5 text-xs">
                      <p className="font-medium text-sand-800">{shippingQuote.region}</p>
                      {shippingQuote.options.map((opt) => (
                        <div key={opt.id} className="flex justify-between text-sand-900">
                          <span>
                            {opt.name} ({opt.days} dias úteis)
                          </span>
                          <span className="font-semibold">
                            {opt.price === 0 ? "GRÁTIS" : formatBRL(opt.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {checkoutSuccess && (
                <div className="rounded-xl border border-sage-600 bg-sage-600/10 p-4 text-xs text-sand-900">
                  Pedido registrado! Faça login em <strong>/login</strong> para acompanhar o andamento artesanal da sua peça.
                </div>
              )}
            </div>

            {/* Rodapé da Sacola */}
            {cart.length > 0 && (
              <div className="border-t border-sand-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between text-sm">
                  <span className="text-sand-800">Subtotal</span>
                  <span className="text-lg font-bold text-sand-900">{formatBRL(subtotal)}</span>
                </div>
                <button
                  onClick={() => setCheckoutSuccess(true)}
                  className="w-full rounded-full bg-terracotta-500 py-3.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-terracotta-600"
                >
                  Finalizar Pedido
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
