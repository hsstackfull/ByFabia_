'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'buttons' | 'email' | 'otp'>('buttons');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_code', email, lgpdAccepted }),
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75" />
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
              onClick={() => setStep('email')}
              className="w-full h-12 bg-white text-black text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-neutral-200 transition-colors"
            >
              CONTINUAR COM GOOGLE
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full h-12 bg-black/45 backdrop-blur-xs border border-white/70 text-white text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-white hover:text-black transition-colors"
            >
              CONTINUAR COM APPLE
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full h-12 bg-black/45 backdrop-blur-xs border border-white/70 text-white text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center hover:bg-white hover:text-black transition-colors"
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="SEU E-MAIL"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-xs tracking-[0.18em] placeholder:text-neutral-400 focus:outline-none"
            />
            <label className="flex items-start gap-2 text-[10px] text-neutral-200 tracking-wider leading-relaxed">
              <input
                type="checkbox"
                checked={lgpdAccepted}
                onChange={(e) => setLgpdAccepted(e.target.checked)}
                required
                className="mt-0.5 accent-white"
              />
              <span>
                Concordo com os{' '}
                <Link href="/legal" className="underline text-white">
                  Termos de Uso, Política de Trocas (7 dias) e Privacidade (LGPD)
                </Link>
                .
              </span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-200 transition-colors"
            >
              {loading ? 'ENVIANDO CÓDIGO...' : 'RECEBER CÓDIGO DE ACESSO'}
            </button>
            <button
              type="button"
              onClick={() => setStep('buttons')}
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
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CÓDIGO DE 6 DÍGITOS"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-center text-sm tracking-[0.35em] placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-200 transition-colors"
            >
              {loading ? 'VALIDANDO...' : 'CONFIRMAR E ENTRAR'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}