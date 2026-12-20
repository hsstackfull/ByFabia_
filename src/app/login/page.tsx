'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Check, X } from 'lucide-react';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<'buttons' | 'email' | 'otp'>('buttons');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [highlightTerms, setHighlightTerms] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'trocas' | 'garantia' | 'lgpd'>('trocas');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const errParam = searchParams.get('error');
    if (!errParam) return;
    const errorMap: Record<string, string> = {
      google_not_configured: 'Login com Google indisponível no momento. Entre com seu e-mail.',
      invalid_oauth_state: 'Sessão expirada. Tente entrar novamente.',
      google_token_failed: 'Não foi possível validar o login com Google.',
      google_userinfo_failed: 'Não foi possível obter os dados da sua conta Google.',
      google_email_missing: 'Sua conta Google não informou um e-mail.',
      google_auth_error: 'Erro ao entrar com Google. Tente novamente.',
    };
    setMessage(errorMap[errParam] || 'Não foi possível concluir o acesso.');
  }, [searchParams]);

  function checkTermsBeforeContinue(): boolean {
    if (acceptedTerms) return true;
    setHighlightTerms(true);
    setTimeout(() => setHighlightTerms(false), 1200);
    return false;
  }

  function handleGoogleLogin() {
    if (!checkTermsBeforeContinue()) return;
    setLoading(true);
    setMessage('');
    const nextPath = searchParams.get('next');
    const params = new URLSearchParams({ lgpdAccepted: 'true' });
    if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) params.set('next', nextPath);
    window.location.href = '/api/auth/google?' + params.toString();
  }

  function handleOpenEmail() {
    if (!checkTermsBeforeContinue()) return;
    setMessage('');
    setStep('email');
  }

  async function handleSendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!checkTermsBeforeContinue()) return;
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
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar código');

      setStep('otp');
      setMessage(
        data.devHint
          ? `Código enviado! (Modo Teste: ${data.devHint})`
          : 'Enviamos um código de 6 dígitos para o seu e-mail.'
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

      const nextPath = searchParams.get('next');
      const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;
      router.push(safeNext || data.redirectTo || '/perfil');
      router.refresh();
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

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
          <p className="text-[11px] tracking-[0.12em] uppercase text-center bg-black/80 border border-white/30 py-2.5 px-3">
            {message}
          </p>
        )}

        {step === 'buttons' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full h-12 bg-white text-black text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-neutral-200 transition-colors disabled:opacity-60"
            >
              {loading ? 'CONECTANDO...' : 'CONTINUAR COM GOOGLE'}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleOpenEmail}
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
              placeholder="DIGITE SEU E-MAIL"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-xs tracking-[0.18em] placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-200 transition-colors disabled:opacity-60"
            >
              {loading ? 'ENVIANDO...' : 'CONTINUAR'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMessage('');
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
              {loading ? 'ENTRANDO...' : 'ENTRAR'}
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

        <div
          className={`flex items-center justify-center gap-2 pt-1.5 px-2 py-1.5 transition-all duration-300 ${
            highlightTerms ? 'bg-white/20 ring-1 ring-white' : ''
          }`}
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={acceptedTerms}
            onClick={() => setAcceptedTerms((prev) => !prev)}
            className={`w-4 h-4 shrink-0 border flex items-center justify-center transition-colors ${
              acceptedTerms
                ? 'bg-white border-white text-black'
                : 'bg-black/40 border-white/80 text-transparent hover:border-white'
            }`}
          >
            <Check className="w-3 h-3 stroke-[2.5]" />
          </button>

          <p className="text-[10px] text-neutral-200 tracking-wider leading-snug">
            <button
              type="button"
              onClick={() => setAcceptedTerms((prev) => !prev)}
              className="hover:text-white"
            >
              Concordo com os{' '}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="underline text-white hover:opacity-80 font-medium"
            >
              Termos, Trocas e Privacidade (LGPD)
            </button>
          </p>
        </div>
      </main>

      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-black w-full max-w-md border-t sm:border border-black flex flex-col"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <span className="font-serif text-xs tracking-[0.24em] uppercase">
                POLÍTICAS BYFABIA
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 hover:opacity-60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 border-b border-neutral-200 text-[10px] uppercase tracking-[0.16em]">
              <button
                type="button"
                onClick={() => setActiveTab('trocas')}
                className={`py-3 text-center transition-colors ${
                  activeTab === 'trocas'
                    ? 'bg-black text-white font-medium'
                    : 'bg-neutral-50 text-neutral-600 hover:text-black'
                }`}
              >
                TROCAS 7 DIAS
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('garantia')}
                className={`py-3 text-center border-x border-neutral-200 transition-colors ${
                  activeTab === 'garantia'
                    ? 'bg-black text-white font-medium'
                    : 'bg-neutral-50 text-neutral-600 hover:text-black'
                }`}
              >
                GARANTIA
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('lgpd')}
                className={`py-3 text-center transition-colors ${
                  activeTab === 'lgpd'
                    ? 'bg-black text-white font-medium'
                    : 'bg-neutral-50 text-neutral-600 hover:text-black'
                }`}
              >
                LGPD
              </button>
            </div>

            <div className="p-5 text-xs text-neutral-700 leading-relaxed min-h-[135px]">
              {activeTab === 'trocas' && (
                <p>
                  Você tem até <strong className="text-black">7 dias úteis</strong> após o recebimento para solicitar troca ou devolução gratuita, com a peça sem uso, etiqueta original e Passaporte Digital.
                </p>
              )}
              {activeTab === 'garantia' && (
                <p>
                  Peças artesanais requerem cuidado delicado: a garantia não cobre fios puxados por mau uso, lavagem em máquina/secadora ou manchas por perfumes e produtos químicos.
                </p>
              )}
              {activeTab === 'lgpd' && (
                <p>
                  Seus dados, endereço e medidas são protegidos pela <strong className="text-black">Lei nº 13.709/2018 (LGPD)</strong> e usados apenas para confecção sob medida, NF-e e entrega segurada.
                </p>
              )}
            </div>

            <div className="p-4 border-t border-neutral-200 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setDrawerOpen(false);
                }}
                className="flex-1 h-11 bg-black text-white text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition-colors"
              >
                CONCORDAR E CONTINUAR
              </button>
              <Link
                href="/legal"
                target="_blank"
                className="h-11 px-4 border border-black text-black text-[10px] uppercase tracking-[0.18em] flex items-center justify-center hover:bg-neutral-100"
              >
                VER TUDO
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