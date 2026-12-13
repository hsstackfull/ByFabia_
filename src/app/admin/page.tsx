"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, ShoppingCart, PlusCircle, LogOut, ExternalLink } from "lucide-react";
import { INITIAL_CATALOG, ProductItem } from "@/lib/catalogData";

export default function AdminPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_CATALOG);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProductItem["category"]>("Vestidos");
  const [price, setPrice] = useState("");
  const [yarnDetails, setYarnDetails] = useState("100% Algodão Mercerizado");

  function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !price) return;
    const newItem: ProductItem = {
      id: `bf-${Date.now()}`,
      sku: `BF-${Math.floor(100 + Math.random() * 900)}`,
      name,
      category,
      price: Number(price),
      description: "Peça artesanal exclusiva confeccionada sob encomenda.",
      yarnDetails,
      productionDays: 5,
      sizes: ["P", "M", "G"],
      colors: ["Off-White", "Areia"],
      image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
      stock: 5,
      featured: true,
    };
    setProducts((prev) => [newItem, ...prev]);
    setName("");
    setPrice("");
  }

  async function handleLogout() {
    await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-sand-50">
      <header className="border-b border-sand-200 bg-sand-900 text-sand-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <span className="font-serif text-xl tracking-[0.2em] uppercase">ByFabia Admin</span>
            <p className="text-[11px] text-sand-300">Gestão Executiva do Atelier & Catálogo</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-300/40 px-3.5 py-1.5 text-xs hover:bg-sand-800"
            >
              Ver Loja <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-3.5 py-1.5 text-xs font-semibold hover:bg-terracotta-600"
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-sand-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-sand-800 uppercase">
              <span>Peças no Catálogo</span>
              <Package className="h-4 w-4 text-terracotta-500" />
            </div>
            <p className="mt-2 font-serif text-3xl text-sand-900">{products.length}</p>
          </div>
          <div className="rounded-2xl border border-sand-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-sand-800 uppercase">
              <span>Canais Conectados</span>
              <ShoppingCart className="h-4 w-4 text-terracotta-500" />
            </div>
            <p className="mt-2 font-serif text-xl text-sand-900">Site Próprio + Mercado Livre</p>
          </div>
          <div className="rounded-2xl border border-sand-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-sand-800 uppercase">
              <span>Meta Frete Grátis</span>
              <span className="font-semibold text-sage-600">Ativo</span>
            </div>
            <p className="mt-2 font-serif text-3xl text-sand-900">R$ 399,00</p>
          </div>
        </div>

        {/* Cadastro Rápido */}
        <section className="rounded-2xl border border-sand-200 bg-white p-6">
          <h2 className="flex items-center gap-2 font-serif text-xl text-sand-900">
            <PlusCircle className="h-5 w-5 text-terracotta-500" />
            Adicionar Nova Peça ao Catálogo
          </h2>
          <form onSubmit={handleAddProduct} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome da peça"
              className="rounded-xl border border-sand-300 px-3.5 py-2 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductItem["category"])}
              className="rounded-xl border border-sand-300 px-3.5 py-2 text-sm"
            >
              <option value="Vestidos">Vestidos</option>
              <option value="Conjuntos">Conjuntos</option>
              <option value="Saídas de Praia">Saídas de Praia</option>
              <option value="Tops & Blusas">Tops & Blusas</option>
              <option value="Bolsas">Bolsas</option>
            </select>
            <input
              type="number"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Preço (ex: 459.90)"
              className="rounded-xl border border-sand-300 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-terracotta-500 px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase hover:bg-terracotta-600"
            >
              Publicar Peça
            </button>
          </form>
        </section>

        {/* Tabela de Catálogo */}
        <section className="overflow-hidden rounded-2xl border border-sand-200 bg-white">
          <div className="border-b border-sand-200 px-6 py-4">
            <h3 className="font-serif text-lg text-sand-900">Catálogo Ativo</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand-100 text-xs text-sand-800 uppercase">
                <tr>
                  <th className="px-6 py-3">SKU</th>
                  <th className="px-6 py-3">Peça</th>
                  <th className="px-6 py-3">Categoria</th>
                  <th className="px-6 py-3">Fio</th>
                  <th className="px-6 py-3">Preço</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-6 py-3.5 font-mono text-xs">{p.sku}</td>
                    <td className="px-6 py-3.5 font-medium text-sand-900">{p.name}</td>
                    <td className="px-6 py-3.5 text-xs">{p.category}</td>
                    <td className="px-6 py-3.5 text-xs text-sand-800">{p.yarnDetails}</td>
                    <td className="px-6 py-3.5 font-semibold">
                      {p.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
