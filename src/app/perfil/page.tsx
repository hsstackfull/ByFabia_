"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function PerfilPage() {
  const router = useRouter();
  const [saved, setSaved] = useState(false);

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
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="font-serif text-xl tracking-[0.26em] uppercase">
            BYFABIA
          </Link>
          <button onClick={handleLogout} className="text-[11px] tracking-[0.18em] uppercase underline">
            SAIR
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="font-serif text-2xl tracking-[0.08em] uppercase">MINHA CONTA</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
          className="mt-6 space-y-4 border border-atelier-line p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input type="text" placeholder="Busto (cm)" className="border border-atelier-line px-3 py-2 text-xs" />
            <input type="text" placeholder="Cintura (cm)" className="border border-atelier-line px-3 py-2 text-xs" />
            <input type="text" placeholder="Quadril (cm)" className="border border-atelier-line px-3 py-2 text-xs" />
          </div>
          <button type="submit" className="bg-atelier-ink px-6 py-3 text-xs tracking-[0.2em] text-white uppercase">
            SALVAR MEDIDAS
          </button>
          {saved && <p className="text-xs text-atelier-muted">Medidas salvas.</p>}
        </form>
      </main>
    </div>
  );
}
