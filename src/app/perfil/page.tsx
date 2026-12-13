"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ruler, MapPin, LogOut, ArrowLeft, Check } from "lucide-react";

export default function PerfilPage() {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [bust, setBust] = useState("");
  const [waist, setWaist] = useState("");
  const [hips, setHips] = useState("");
  const [cep, setCep] = useState("");

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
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
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-sand-800 hover:text-terracotta-600">
            <ArrowLeft className="h-4 w-4" /> Voltar à Loja
          </Link>
          <span className="font-serif text-lg tracking-[0.2em] uppercase">Minha Conta</span>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-600 hover:underline"
          >
            <LogOut className="h-3.5 w-3.5" /> Sair
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-sand-200 bg-white p-6 sm:p-8">
          <div>
            <h1 className="flex items-center gap-2 font-serif text-xl text-sand-900">
              <Ruler className="h-5 w-5 text-terracotta-500" />
              Medidas Personalizadas para Crochê Sob Encomenda
            </h1>
            <p className="mt-1 text-xs text-sand-800">
              Salve suas medidas em centímetros para peças ajustadas perfeitamente ao seu corpo.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                type="text"
                value={bust}
                onChange={(e) => setBust(e.target.value)}
                placeholder="Busto (cm)"
                className="rounded-xl border border-sand-300 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
                placeholder="Cintura (cm)"
                className="rounded-xl border border-sand-300 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={hips}
                onChange={(e) => setHips(e.target.value)}
                placeholder="Quadril (cm)"
                className="rounded-xl border border-sand-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="border-t border-sand-100 pt-6">
            <h2 className="flex items-center gap-2 font-serif text-lg text-sand-900">
              <MapPin className="h-5 w-5 text-terracotta-500" />
              Endereço Principal de Entrega
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={cep}
                onChange={(e) => setCep(e.target.value)}
                placeholder="CEP (00000-000)"
                className="rounded-xl border border-sand-300 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Rua, Número e Complemento"
                className="rounded-xl border border-sand-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              className="rounded-full bg-sand-900 px-6 py-2.5 text-xs font-semibold tracking-widest text-white uppercase hover:bg-terracotta-500"
            >
              Salvar Preferências
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage-600">
                <Check className="h-4 w-4" /> Preferências salvas!
              </span>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
