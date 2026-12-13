"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, KeyRound, ArrowLeft, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [devCode, setDevCode] = useState("");

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    setDevCode("");

    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível enviar o código.");
      } else {
        setStep("code");
        setInfo(data.message || "Código enviado.");
        if (data.devCode) setDevCode(data.devCode);
      }
    } catch {
      setError("Erro de rede ao solicitar código.");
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-sand-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-sand-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-sand-800 hover:text-terracotta-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para a vitrine
        </Link>

        <div className="mt-6 text-center">
          <span className="font-serif text-2xl tracking-[0.22em] text-sand-900 uppercase">
            ByFabia
          </span>
          <h1 className="mt-3 font-serif text-xl text-sand-900">
            {step === "email" ? "Acesso Seguro" : "Confirme seu Código"}
          </h1>
          <p className="mt-1 text-xs text-sand-800">
            {step === "email"
              ? "Enviaremos um código de 6 dígitos sem necessidade de senha."
              : `Digite o código enviado para ${email}`}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {info && (
          <div className="mt-4 rounded-lg border border-sand-300 bg-sand-100 p-3 text-xs text-sand-900">
            {info}
            {devCode && (
              <p className="mt-1 font-mono text-sm font-bold text-terracotta-600">
                Código de teste: {devCode}
              </p>
            )}
          </div>
        )}

        {step === "email" ? (
          <form onSubmit={handleSendCode} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold tracking-wider text-sand-900 uppercase">
                Seu E-mail
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sand-800" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-xl border border-sand-300 py-2.5 pr-4 pl-10 text-sm focus:border-terracotta-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-sand-900 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-terracotta-500 disabled:opacity-60"
            >
              {loading ? "Enviando..." : "Receber Código de Acesso"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold tracking-wider text-sand-900 uppercase">
                Código de 6 Dígitos
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sand-800" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                  className="w-full rounded-xl border border-sand-300 py-2.5 pr-4 pl-10 text-center font-mono text-lg tracking-[0.4em] focus:border-terracotta-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-terracotta-500 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-terracotta-600 disabled:opacity-60"
            >
              {loading ? "Validando..." : "Entrar na Conta"}
            </button>

            <button
              type="button"
              onClick={() => setStep("email")}
              className="w-full text-center text-xs text-sand-800 hover:underline"
            >
              Alterar e-mail
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-sand-100 pt-4 text-[11px] text-sand-800">
          <ShieldCheck className="h-3.5 w-3.5 text-terracotta-500" />
          Autenticação protegida por token criptografado
        </div>
      </div>
    </div>
  );
}
