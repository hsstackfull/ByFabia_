"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INITIAL_CATALOG, ProductItem } from "@/lib/catalogData";

export default function AdminPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_CATALOG);
  const [name, setName] = useState("");
  const [yarnDetails, setYarnDetails] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<ProductItem["category"]>("ATELIÊ");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !price) return;
    const item: ProductItem = {
      id: `bf-${Date.now()}`,
      sku: `BF-AT-${Math.floor(100 + Math.random() * 900)}`,
      name: name.toUpperCase(),
      category,
      price: Number(price),
      description: "Peça artesanal feita à mão.",
      yarnDetails: yarnDetails || "Algodão Egípcio",
      productionDays: 8,
      sizes: ["P", "M", "G"],
      colors: ["Cru & Preto"],
      image: "/images/vestido-calice.jpg",
      stock: 3,
      featured: true,
    };
    setProducts((prev) => [item, ...prev]);
    setName("");
    setYarnDetails("");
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
    <div className="min-h-screen bg-atelier-paper text-atelier-ink">
      <header className="border-b border-atelier-line px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="font-serif text-xl tracking-[0.26em] uppercase">
            BYFABIA
          </Link>
          <span className="text-[11px] tracking-[0.2em] uppercase">ATELIÊ ADMIN</span>
          <button
            onClick={handleLogout}
            className="text-[11px] tracking-[0.18em] uppercase underline"
          >
            SAIR
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 border border-atelier-line p-6 sm:grid-cols-5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da peça"
            className="border border-atelier-line px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={yarnDetails}
            onChange={(e) => setYarnDetails(e.target.value)}
            placeholder="Fio / Composição"
            className="border border-atelier-line px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductItem["category"])}
            className="border border-atelier-line px-3 py-2 text-xs"
          >
            <option value="NOVIDADES">NOVIDADES</option>
            <option value="COLEÇÕES">COLEÇÕES</option>
            <option value="SOB ENCOMENDA">SOB ENCOMENDA</option>
            <option value="ATELIÊ">ATELIÊ</option>
          </select>
          <input
            type="number"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Valor (R$)"
            className="border border-atelier-line px-3 py-2 text-xs"
          />
          <button type="submit" className="bg-atelier-ink py-2 text-xs tracking-[0.18em] text-white uppercase">
            PUBLICAR
          </button>
        </form>

        <div className="divide-y divide-atelier-line border border-atelier-line">
          {products.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-6 py-4 text-xs">
              <div>
                <p className="font-semibold tracking-wider uppercase">{p.name}</p>
                <p className="text-atelier-muted">{p.yarnDetails}</p>
              </div>
              <p className="font-medium">
                R$ {p.price.toLocaleString("pt-BR")}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
