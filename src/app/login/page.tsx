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
  const [termsOpen, setTermsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  function handleGoogleLogin() {
    window.location.href = '/api/auth/google';
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const acceptedNow = true;
    if (!lgpdAccepted) {
      setLgpdAccepted(true);
    }

    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_code',
          email: email.trim(),
          lgpdAccepted: acceptedNow,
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
        body: JSON.stringify({
          action: 'verify_code',
          email: email.trim(),
          code: code.trim(),
        }),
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

  return (
    <div className="min-h-screen w-full bg-black text-white relative flex flex-col justify-between overflow-hidden">
      {/* Arte Editorial em Tela Cheia */}
      <div className="fixed inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=1800&auto=format&fit=crop"
          alt="BYFABIA Editorial"
          className="w-full h-full object-cover object-center brightness-75 contrast-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20" />
      </div>

      {/* Assinatura Topo */}
      <header className="relative z-10 w-full pt-10 px-6 flex justify-center">
        <Link href="/" className="font-serif text-2xl md:text-3xl tracking-[0.35em] uppercase text-white">
          BYFABIA
        </Link>
      </header>

      <div className="flex-1" />

      {/* Bloco Ancorado na Base ("Desce Tudo") */}
      <main className="relative z-10 w-full max-w-md mx-auto px-6 pb-10 md:pb-14 flex flex-col gap-3">
        {message && (
          <p className="text-[11px] tracking-[0.12em] uppercase text-center bg-black/80 border border-white/30 py-2.5 px-3">
            {message}
          </p>
        )}

        {step === 'buttons' && (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-12 bg-white text-black text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-3 hover:bg-neutral-200 transition-colors"
            >
              CONTINUAR COM GOOGLE
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full h-12 bg-black/75 backdrop-blur-md border border-white/35 text-white text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-3 hover:bg-white hover:text-black transition-colors"
            >
              CONTINUAR COM APPLE
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full h-12 bg-transparent border border-white/35 text-white text-xs uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-3 hover:border-white transition-colors"
            >
              CONTINUAR COM E-MAIL
            </button>
          </>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendCode} className="flex flex-col gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="SEU E-MAIL"
              className="w-full h-12 px-4 bg-black/85 border border-white text-white text-xs tracking-[0.18em] placeholder:text-neutral-400 focus:outline-none"
            />

            {/* Toggle Dinâmico + Resumo Expansível */}
            <div className="bg-black/75 backdrop-blur-md border border-white/25 px-3.5 py-2.5 transition-colors">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={lgpdAccepted}
                  onClick={() => setLgpdAccepted((prev) => !prev)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      lgpdAccepted ? 'bg-white' : 'bg-white/25'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full transition-transform ${
                        lgpdAccepted ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                      }`}
                    />
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-neutral-200">
                    {lgpdAccepted ? 'Termos & LGPD ativos' : 'Ativar Termos & LGPD'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTermsOpen((prev) => !prev)}
                  className="text-[10px] uppercase tracking-[0.16em] text-neutral-400 hover:text-white underline shrink-0"
                >
                  {termsOpen ? 'Ocultar' : 'Detalhes'}
                </button>
              </div>

              {termsOpen && (
                <p className="mt-2.5 pt-2 border-t border-white/15 text-[10px] text-neutral-300 tracking-wider leading-relaxed">
                  Ao prosseguir, você concorda com os{' '}
                  <Link href="/legal" className="underline text-white">
                    Termos de Uso, Política de Trocas (7 dias) e Privacidade (LGPD)
                  </Link>
                  . Se estiver desativado, será ativado automaticamente ao enviar o código.
                </p>
              )}
            </div>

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
              className="text-[10px] uppercase tracking-[0.2em] text-neutral-400 hover:text-white pt-1"
            >
              VOLTAR
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="flex flex-col gap-3">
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
            <button
              type="button"
              onClick={() => setStep('email')}
              className="text-[10px] uppercase tracking-[0.2em] text-neutral-400 hover:text-white pt-1"
            >
              ALTERAR E-MAIL
            </button>
          </form>
        )}
      </main>
    </div>
  );
}