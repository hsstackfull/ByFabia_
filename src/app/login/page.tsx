'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Check, X } from 'lucide-react';

const TERMS_VERSION = 'v1.0-2026';
const TERMS_STORAGE_KEY = 'byfabia_lgpd_consent_v1';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<'buttons' | 'email' | 'otp'>('buttons');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TERMS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.accepted && parsed?.version === TERMS_VERSION) {
          setLgpdAccepted(true);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    const errParam = searchParams.get('error');
    if (!errParam) return;
    const errorMap: Record<string, string> = {
      google_not_configured: 'Login com Google não configurado no servidor. Use seu e-mail.',
      invalid_oauth_state: 'Sessão de autenticação expirada. Tente novamente.',
      google_token_failed: 'Não foi possível validar o login com Google.',
      google_userinfo_failed: 'Não foi possível obter os dados da sua conta Google.',
      google_email_missing: 'Sua conta Google não retornou um e-mail válido.',
      google_auth_error: 'Erro ao concluir login com Google. Tente novamente.',
    };
    setMessage(errorMap[errParam] || 'Não foi possível concluir o acesso.');
  }, [searchParams]);

  function toggleConsent(nextValue: boolean) {
    setLgpdAccepted(nextValue);
    if (nextValue) {
      setConsentError(false);
      setMessage('');
      try {
        window.localStorage.setItem(
          TERMS_STORAGE_KEY,
          JSON.stringify({
            accepted: true,
            version: TERMS_VERSION,
            acceptedAt: new Date().toISOString(),
          })
        );
      } catch {}
    } else {
      try {
        window.localStorage.removeItem(TERMS_STORAGE_KEY);
      } catch {}
    }
  }

  function ensureConsent(): boolean {
    if (lgpdAccepted) return true;
    setConsentError(true);
    setMessage('Marque a caixa de aceite dos Termos e LGPD para continuar.');
    return false;
  }

  function handleGoogleLogin() {
    if (!ensureConsent()) return;
    setLoading(true);
    setMessage('');
    const params = new URLSearchParams({
      lgpdAccepted: 'true',
      termsVersion: TERMS_VERSION,
    });
    window.location.href = `/api/auth/google?${params.toString()}`;
  }

  function handleOpenEmailStep() {
    if (!ensureConsent()) return;
    setMessage('');
    setStep('email');
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureConsent()) return;
    setLoading(true);
    setMessage('');

    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_code',
          email,
          lgpdAccepted: true,
          termsVersion: TERMS_VERSION,
          consentTimestamp: new Date().toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar código');

      setStep('otp');
      setMessage(
        data.devHint
          ? `Código de confirmação enviado! (Modo Teste: ${data.devHint})`
          : 'Código de 6 dígitos enviado para seu e-mail.'
      );
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_code', email, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Código inválido');

      router.push(data.redirectTo || '/perfil');
      router.refresh();
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  const ConsentBox = (
    <div
      className={`p-3 border transition-colors ${
        consentError
          ? 'bg-red-950/75 border-red-400'
          : 'bg-black/65 backdrop-blur-xs border-white/30'
      }`}
    >
      <div className="flex items-start gap-2.5 text-[10px] text-neutral-200 tracking-wider leading-relaxed">
        <button
          type="button"
          role="checkbox"
          aria-checked={lgpdAccepted}
          aria-label="Aceitar Termos de Uso e Política de Privacidade"
          onClick={() => toggleConsent(!lgpdAccepted)}
          className={`mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center transition-colors ${
            lgpdAccepted
              ? 'bg-white border-white text-black'
              : consentError
              ? 'bg-transparent border-red-400 text-transparent'
              : 'bg-black/60 border-white/80 text-transparent hover:border-white'
          }`}
        >
          <Check className="w-3 h-3 stroke-[2.5]" />
        </button>

        <span className="select-none">
          <button
            type="button"
            onClick={() => toggleConsent(!lgpdAccepted)}
            className="text-left inline hover:text-white"
          >
            Li e concordo com os{' '}
          </button>
          <button
            type="button"
            onClick={() => setTermsModalOpen(true)}
            className="underline text-white hover:opacity-80 font-medium"
          >
            Termos de Uso, Política de Trocas (7 dias) e Privacidade (LGPD)
          </button>
          .
        </span>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-neutral-900 text-white relative flex flex-col justify-between overflow-x-hidden">
      <div className="fixed inset-0 z-0">
        <img
          src="/images/login-editorial.jpeg"
          alt="BYFABIA Editorial"
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />
      </div>

      <header className="relative z-10 w-full pt-8 sm:pt-10 px-6 flex justify-center">
        <Link
          href="/"
          className="font-serif text-2xl sm:text-3xl tracking-[0.35em] uppercase text-white"
        >
          BYFABIA
        </Link>
      </header>

      <div className="flex-1" />

      <main className="relative z-10 w-full max-w-md mx-auto px-5 sm:px-6 pb-8 sm:pb-12 flex flex-col gap-2.5">
        {message && (
          <p className="text-[11px] tracking-[0.12em] uppercase text-center bg-black/85 border border-white/35 py-2.5 px-3">
            {message}
          </p>
        )}

        {step === 'buttons' && (
          <>
            {ConsentBox}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full h-12 bg-white text-black text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-neutral-200 transition-colors disabled:opacity-60"
            >
              {loading ? 'REDIRECIONANDO...' : 'CONTINUAR COM GOOGLE'}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleOpenEmailStep}
              className="w-full h-12 bg-black/45 backdrop-blur-xs border border-white/70 text-white text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-white hover:text-black transition-colors disabled:opacity-60"
            >
              CONTINUAR COM E-MAIL
            </button>
          </>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendCode} className="flex flex-col gap-3 bg-black/75 backdrop-blur-xs p-4 border border-white/25">
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="SEU E-MAIL"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-xs tracking-[0.18em] placeholder:text-neutral-400 focus:outline-none"
            />

            {ConsentBox}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-200 transition-colors disabled:opacity-60"
            >
              {loading ? 'ENVIANDO CÓDIGO...' : 'RECEBER CÓDIGO DE ACESSO'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMessage('');
                setConsentError(false);
                setStep('buttons');
              }}
              className="text-[10px] uppercase tracking-[0.2em] text-neutral-300 hover:text-white pt-1"
            >
              VOLTAR
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="flex flex-col gap-3 bg-black/75 backdrop-blur-xs p-4 border border-white/25">
            <input
              type="text"
              required
              autoFocus
              maxLength={6}
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="CÓDIGO DE 6 DÍGITOS"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-center text-sm tracking-[0.35em] placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-200 transition-colors disabled:opacity-60"
            >
              {loading ? 'VALIDANDO...' : 'CONFIRMAR E ENTRAR'}
            </button>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={handleSendCode}
                className="text-[10px] uppercase tracking-[0.2em] text-neutral-300 hover:text-white"
              >
                REENVIAR CÓDIGO
              </button>
              <button
                type="button"
                onClick={() => {
                  setCode('');
                  setMessage('');
                  setStep('email');
                }}
                className="text-[10px] uppercase tracking-[0.2em] text-neutral-300 hover:text-white"
              >
                TROCAR E-MAIL
              </button>
            </div>
          </form>
        )}
      </main>

      {termsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white text-black border border-black w-full max-w-lg max-h-[85dvh] flex flex-col justify-between">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="font-serif text-sm sm:text-base tracking-[0.2em] uppercase">
                TERMOS, TROCAS & LGPD
              </h2>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Fechar termos"
                className="p-1 hover:opacity-60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-neutral-700">
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.18em] font-semibold text-black mb-1">
                  1. TROCAS E DEVOLUÇÕES (7 DIAS ÚTEIS)
                </h3>
                <p>
                  Prazo legal de até 7 (sete) dias úteis após o recebimento para troca ou devolução por arrependimento, com a peça intacta, sem uso e acompanhada do Passaporte Digital e etiqueta original.
                </p>
              </div>

              <div className="bg-[#FAF9F6] border border-neutral-200 p-3.5">
                <h3 className="text-[10px] uppercase tracking-[0.18em] font-semibold text-black mb-1">
                  2. EXCLUSÕES DE GARANTIA
                </h3>
                <p>
                  A garantia não cobre mau uso (fios puxados), má lavagem (máquina, secadora, água quente ou alvejante) nem manchas por perfumes, cosméticos ou produtos químicos.
                </p>
              </div>

              <div>
                <h3 className="text-[10px] uppercase tracking-[0.18em] font-semibold text-black mb-1">
                  3. PRIVACIDADE E DADOS (LGPD — LEI Nº 13.709/2018)
                </h3>
                <p>
                  Seus dados, endereço e medidas corporais são utilizados exclusivamente para confecção artesanal sob medida, emissão de NF-e e entrega segurada.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-200 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  toggleConsent(true);
                  setTermsModalOpen(false);
                }}
                className="flex-1 h-11 bg-black text-white text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition-colors"
              >
                LI E CONCORDO
              </button>
              <Link
                href="/legal"
                target="_blank"
                className="h-11 px-4 border border-black text-black text-[10px] uppercase tracking-[0.18em] flex items-center justify-center hover:bg-neutral-100 transition-colors"
              >
                PÁGINA COMPLETA
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] w-full bg-neutral-900" />}>
      <LoginContent />
    </Suspense>
  );
}