'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type CartItem = {
  product: { id: string; name: string; price: number; image?: string };
  size: string;
  color: string;
  quantity: number;
  customMeasurements?: { bust: string; waist: string; hips: string };
};

type PixResult = {
  orderNumber: string;
  total: number;
  payment: { qrCode?: string | null; qrCodeBase64?: string | null; ticketUrl?: string | null };
};

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pix, setPix] = useState<PixResult | null>(null);
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.product?.price || 0) * item.quantity, 0),
    [cart],
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem('byfabia_cart');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setCart(parsed);
    } catch {}
    setLoaded(true);
  }, []);

  async function createPixPayment() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/checkout/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'pix',
          termsAccepted: accepted,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            ...(item.customMeasurements ? {
              customMeasurements: {
                bust: Number(item.customMeasurements.bust),
                waist: Number(item.customMeasurements.waist),
                hips: Number(item.customMeasurements.hips),
              },
            } : {}),
          })),
        }),
      });
      const data = await response.json();
      if (response.status === 401) {
        router.push('/login?next=/checkout');
        return;
      }
      if (!response.ok) throw new Error(data.error || 'Não foi possível iniciar o pagamento.');
      setPix(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao conectar ao servidor.');
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) return <main className="min-h-screen bg-white p-8 text-sm">Carregando sacola...</main>;

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-black">
      <header className="border-b border-neutral-200 bg-white px-5 py-5">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <Link href="/" className="font-serif tracking-[0.3em] text-lg">BYFABIA</Link>
          <span className="text-[10px] uppercase tracking-[0.2em]">Checkout seguro</span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl grid gap-8 px-5 py-10 md:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">Finalização</p>
            <h1 className="mt-2 font-serif text-3xl">Sua compra</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Para concluir, entre na sua conta e mantenha seu CPF e endereço de entrega atualizados no perfil.
            </p>
          </div>

          {!pix ? (
            <div className="border border-neutral-200 bg-white p-5 sm:p-7 space-y-5">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">Forma de pagamento</h2>
                <div className="mt-3 border border-black bg-[#FAF9F6] p-4">
                  <p className="text-sm font-medium">Pix</p>
                  <p className="mt-1 text-xs text-neutral-600">QR Code e código Copia e Cola gerados pelo Mercado Pago.</p>
                </div>
                <div className="mt-3 border border-neutral-200 p-4 opacity-60">
                  <p className="text-sm font-medium">Cartão de crédito</p>
                  <p className="mt-1 text-xs text-neutral-500">O formulário seguro de cartão está em implementação; não informe dados de cartão nesta página.</p>
                </div>
              </div>

              <label className="flex items-start gap-3 text-xs leading-relaxed">
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5" />
                <span>Li e aceito os <Link href="/legal" className="underline">termos de compra, entrega, trocas e privacidade</Link>.</span>
              </label>

              {error && <p role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-800">{error}</p>}

              <button
                type="button"
                onClick={createPixPayment}
                disabled={busy || cart.length === 0 || !accepted}
                className="w-full bg-black px-5 py-4 text-xs uppercase tracking-[0.2em] text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? 'GERANDO PIX...' : 'GERAR PAGAMENTO PIX'}
              </button>
              <p className="text-[10px] text-neutral-500">O valor final e a disponibilidade dos produtos são confirmados no servidor antes da cobrança.</p>
            </div>
          ) : (
            <div className="border border-neutral-200 bg-white p-5 sm:p-7 space-y-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">Pedido {pix.orderNumber}</p>
              <h2 className="font-serif text-2xl">Pix gerado</h2>
              <p className="text-sm">Total: <strong>R$ {pix.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></p>
              {pix.payment.qrCodeBase64 && (
                <div className="flex justify-center">
                  <img alt="QR Code Pix" className="h-56 w-56 object-contain" src={`data:image/png;base64,${pix.payment.qrCodeBase64}`} />
                </div>
              )}
              {pix.payment.qrCode && (
                <div>
                  <label className="mb-2 block text-[10px] uppercase tracking-[0.16em]">Pix Copia e Cola</label>
                  <textarea readOnly value={pix.payment.qrCode} className="min-h-24 w-full border border-neutral-300 p-3 text-xs" />
                  <button type="button" onClick={() => navigator.clipboard.writeText(pix.payment.qrCode || '')} className="mt-2 border border-black px-4 py-2 text-[10px] uppercase tracking-widest">Copiar código Pix</button>
                </div>
              )}
              {pix.payment.ticketUrl && <a href={pix.payment.ticketUrl} target="_blank" rel="noreferrer" className="block text-center text-xs underline">Abrir instruções de pagamento</a>}
              <p className="text-xs text-neutral-500">O pedido será confirmado após a notificação segura do Mercado Pago. Não feche esta página antes de copiar o código.</p>
              <Link href="/" className="block text-center text-xs underline">Voltar à loja</Link>
            </div>
          )}
        </section>

        <aside className="h-fit border border-neutral-200 bg-white p-5 sm:p-6">
          <h2 className="text-xs uppercase tracking-[0.2em] font-semibold">Resumo da sacola</h2>
          {cart.length === 0 ? (
            <p className="py-8 text-sm text-neutral-500">Sua sacola está vazia.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {cart.map((item, index) => (
                <div key={index} className="flex justify-between gap-4 border-b border-neutral-100 pb-3 text-xs">
                  <div>
                    <p className="font-medium">{item.product.name}</p>
                    <p className="mt-1 text-neutral-500">{item.color} · {item.size} · Qtd. {item.quantity}</p>
                  </div>
                  <p className="whitespace-nowrap">R$ {(item.product.price * item.quantity).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
              ))}
              <div className="flex justify-between pt-2 text-sm font-semibold">
                <span>Subtotal estimado</span>
                <span>R$ {subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[10px] leading-relaxed text-neutral-500">Frete e total definitivo serão calculados novamente no servidor conforme as regras vigentes da loja.</p>
              <button type="button" onClick={() => router.push('/')} className="w-full border border-neutral-300 py-3 text-[10px] uppercase tracking-widest">Continuar comprando</button>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
