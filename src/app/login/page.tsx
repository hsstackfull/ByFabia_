"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState("");

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setDevCode("");

    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao enviar código.");
      } else {
        setStep("code");
        if (data.devCode) setDevCode(data.devCode);
      }
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Código inválido.");
      } else {
        router.push(data.redirectTo || "/perfil");
        router.refresh();
      }
    } catch {
      setError("Erro ao validar código.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-[#1F1D1A] text-white">
      <img
        src="/images/login-editorial.jpg"
        alt="BYFABIA Editorial"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/65" />

      {/* Topo com Logo BYFABIA */}
      <header className="relative z-10 flex items-center justify-between px-6 pt-8">
        <Link href="/" className="text-[11px] tracking-[0.2em] text-white/80 uppercase hover:text-white">
          LOJA
        </Link>
        <Link
          href="/"
          className="font-serif text-2xl tracking-[0.3em] text-white uppercase sm:text-3xl"
        >
          BYFABIA
        </Link>
        <span className="w-10" />
      </header>

      {/* Botões Inferiores */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-3 px-6 pb-10">
        <button
          type="button"
          onClick={() => setShowEmailModal(true)}
          className="w-full bg-white py-3.5 text-xs font-medium tracking-[0.2em] text-[#141413] uppercase transition hover:bg-white/90"
        >
          CONTINUAR COM GOOGLE
        </button>

        <button
          type="button"
          onClick={() => setShowEmailModal(true)}
          className="w-full border border-white/75 bg-black/25 py-3.5 text-xs font-medium tracking-[0.2em] text-white uppercase backdrop-blur-[2px] transition hover:bg-white/10"
        >
          CONTINUAR COM APPLE
        </button>

        <button
          type="button"
          onClick={() => setShowEmailModal(true)}
          className="w-full border border-white/75 bg-black/25 py-3.5 text-xs font-medium tracking-[0.2em] text-white uppercase backdrop-blur-[2px] transition hover:bg-white/10"
        >
          CONTINUAR COM E-MAIL
        </button>
      </div>

      {/* Modal 2FA por E-mail */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative w-full max-w-sm bg-white p-7 text-[#141413]">
            <button
              onClick={() => {
                setShowEmailModal(false);
                setStep("email");
                setError("");
              }}
              className="absolute top-4 right-4 text-[#141413]"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="font-serif text-lg tracking-[0.14em] uppercase">
              {step === "email" ? "ACESSO POR E-MAIL" : "CONFIRMAR CÓDIGO"}
            </h2>
            <p className="mt-1 text-xs text-[#6E6A63]">
              {step === "email"
                ? "Digite seu e-mail para receber um código de 6 dígitos."
                : `Código enviado para ${email}`}
            </p>

            {error && (
              <p className="mt-3 border border-red-300 bg-red-50 p-2.5 text-xs text-red-700">
                {error}
              </p>
            )}

            {devCode && (
              <p className="mt-3 border border-[#E5E2DC] bg-[#F4F2EE] p-2.5 font-mono text-xs font-semibold">
                Código: {devCode}
              </p>
            )}

            {step === "email" ? (
              <form onSubmit={handleSendCode} className="mt-5 space-y-4">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full border border-[#E5E2DC] px-3.5 py-2.5 text-xs focus:border-[#141413] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#141413] py-3 text-xs tracking-[0.2em] text-white uppercase"
                >
                  {loading ? "ENVIANDO..." : "ENVIAR CÓDIGO"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyCode} className="mt-5 space-y-4">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                  className="w-full border border-[#E5E2DC] px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.35em] focus:border-[#141413] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#141413] py-3 text-xs tracking-[0.2em] text-white uppercase"
                >
                  {loading ? "VALIDANDO..." : "ENTRAR"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
