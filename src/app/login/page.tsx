'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Sparkles, ArrowLeft, CheckCircle2, Mail, ChevronDown, ChevronUp } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'choose' | 'email' | 'otp'>('choose');
  const [providerHint, setProviderHint] = useState<string>('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  // Aceite dinâmico e intuitivo: ativo por padrão com possibilidade de alternar ou ler o resumo na hora
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [showTermsSummary, setShowTermsSummary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info' | 'success'; text: string } | null>(null);

  function handleQuickProvider(provider: 'Google' | 'Apple' | 'E-mail') {
    setFeedback(null);
    if (!termsAccepted) {
      setTermsAccepted(true);
    }
    setProviderHint(provider);
    setStep('email');
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!termsAccepted) {
      setTermsAccepted(true);
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_code',
          email: email.trim(),
          lgpdAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível enviar o código.');
      }
      setStep('otp');
      setFeedback({
        type: 'success',
        text: data.devHint
          ? `Código enviado! Código de teste: ${data.devHint}`
          : `Enviamos um código de 6 dígitos para ${email.trim()}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Erro ao enviar o código de acesso.',
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_code',
          email: email.trim(),
          code: code.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Código inválido ou expirado.');
      }

      setFeedback({ type: 'success', text: 'Acesso confirmado. Redirecionando...' });
      const target = data.role === 'admin' ? '/admin' : data.redirectTo || '/perfil';
      router.push(target);
      router.refresh();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Falha na verificação do código.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden bg-[#171513] text-white">
      <img
        src="/images/login-editorial.jpg"
        alt="BYFABIA — Alta-Costura em Crochê"
        className="absolute inset-0 h-full w-full object-cover object-top opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/80" />

      {/* Topo Responsivo */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-5 sm:px-8 sm:pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3.5 py-1.5 text-[11px] tracking-[0.18em] text-white/90 uppercase backdrop-blur-md transition hover:bg-white hover:text-[#141413]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Vitrine</span>
        </Link>

        <Link
          href="/"
          className="font-serif text-xl tracking-[0.28em] text-white uppercase sm:text-3xl"
        >
          BYFABIA
        </Link>

        <Link
          href="/legal"
          className="hidden text-[11px] tracking-[0.18em] text-white/80 uppercase hover:text-white sm:inline-block"
        >
          LGPD & Termos
        </Link>
        <span className="w-16 sm:hidden" />
      </header>

      {/* Área Central / Inferior Dinâmica para Celular, Tablet, Desktop e TV */}
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-col justify-end px-4 pb-6 pt-12 sm:px-6 sm:pb-12">
        <div className="rounded-2xl border border-white/15 bg-black/55 p-5 shadow-2xl backdrop-blur-xl sm:p-7">
          {/* Barra Dinâmica de Consentimento LGPD / Termos (sem checkbox duro) */}
          <div className="mb-5 rounded-xl border border-white/15 bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setTermsAccepted((v) => !v)}
                className="flex flex-1 items-center gap-2.5 text-left"
              >
                <span
                  className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    termsAccepted ? 'bg-white' : 'bg-white/25'
                  }`}
                  aria-pressed={termsAccepted}
                >
                  <span
                    className={`h-5 w-5 rounded-full transition-transform ${
                      termsAccepted
                        ? 'translate-x-5 bg-[#141413]'
                        : 'translate-x-0 bg-white'
                    }`}
                  />
                </span>
                <span className="text-[11px] leading-snug text-white/90 sm:text-xs">
                  {termsAccepted
                    ? 'Termos & LGPD ativos para sua sessão segura'
                    : 'Toque para ativar Termos & LGPD'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowTermsSummary((s) => !s)}
                aria-label="Ver detalhes dos termos"
                className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                {showTermsSummary ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>

            {showTermsSummary && (
              <div className="mt-2.5 border-t border-white/10 pt-2.5 text-[11px] leading-relaxed text-white/75">
                Ao prosseguir, você concorda com os{' '}
                <Link href="/legal" className="underline text-white">
                  Termos do Ateliê
                </Link>{' '}
                e o tratamento de dados conforme a LGPD para envio de código de acesso e acompanhamento de encomendas.
              </div>
            )}
          </div>

          {feedback && (
            <div
              className={`mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.type === 'error'
                  ? 'border-red-400/50 bg-red-950/70 text-red-200'
                  : 'border-emerald-400/40 bg-emerald-950/60 text-emerald-100'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          {step === 'choose' && (
            <div className="space-y-3">
              <div className="mb-3 text-center">
                <p className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.22em] text-white/75 uppercase">
                  <Sparkles className="h-3 w-3" />
                  <span>Acesso Rápido & Sem Senha</span>
                </p>
                <h1 className="mt-1 font-serif text-xl tracking-[0.06em] text-white sm:text-2xl">
                  Entrar ou Criar Conta
                </h1>
              </div>

              <button
                type="button"
                onClick={() => handleQuickProvider('Google')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3.5 text-xs font-semibold tracking-[0.18em] text-[#141413] uppercase transition hover:bg-white/90 active:scale-[0.99]"
              >
                <span>CONTINUAR COM GOOGLE</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickProvider('Apple')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase transition hover:bg-white/20 active:scale-[0.99]"
              >
                <span>CONTINUAR COM APPLE</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickProvider('E-mail')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-black/40 py-3.5 text-xs font-medium tracking-[0.18em] text-white uppercase transition hover:bg-white/15 active:scale-[0.99]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>CONTINUAR COM E-MAIL</span>
              </button>
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setStep('choose');
                    setFeedback(null);
                  }}
                  className="text-[11px] tracking-[0.16em] text-white/75 uppercase hover:text-white"
                >
                  ← Voltar às opções
                </button>
                {providerHint && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] tracking-widest uppercase">
                    Via {providerHint}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[11px] tracking-[0.18em] text-white/80 uppercase">
                  Seu E-mail
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="mt-2 w-full rounded-xl border border-white/25 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-white py-3.5 text-xs font-semibold tracking-[0.2em] text-[#141413] uppercase transition hover:bg-white/90 disabled:opacity-50"
              >
                {loading ? 'ENVIANDO CÓDIGO...' : 'RECEBER CÓDIGO DE 6 DÍGITOS'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setFeedback(null);
                  }}
                  className="text-[11px] tracking-[0.16em] text-white/75 uppercase hover:text-white"
                >
                  ← Trocar e-mail
                </button>
                <span className="text-[11px] text-white/70 truncate max-w-[180px]">{email}</span>
              </div>

              <div>
                <label className="block text-[11px] tracking-[0.18em] text-white/80 uppercase">
                  Código de Verificação
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="mt-2 w-full rounded-xl border border-white/25 bg-black/50 px-4 py-3 text-center font-mono text-lg tracking-[0.4em] text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-white py-3.5 text-xs font-semibold tracking-[0.2em] text-[#141413] uppercase transition hover:bg-white/90 disabled:opacity-50"
              >
                {loading ? 'VERIFICANDO...' : 'CONFIRMAR E ENTRAR'}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-white/65">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Sessão criptografada • Ateliê ByFabia</span>
          </div>
        </div>
      </main>
    </div>
  );
}
