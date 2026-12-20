'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type CheckoutItem = {
  product: { id: string; name: string; price: number };
  size: string;
  color: string;
  quantity: number;
  customMeasurements?: { bust: string; waist: string; hips: string };
};

type Profile = {
  name: string;
  cpf: string;
  address: { cep: string; street: string; number: string; complement: string; neighborhood: string; city: string; state: string };
};

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const sessionRes = await fetch('/api/auth/session', { cache: 'no-store' });
        const session = await sessionRes.json();
        if (!sessionRes.ok || !session.authenticated) {
          router.replace('/login?next=%2Fcheckout');
          return;
        }
        const stored = sessionStorage.getItem('byfabia_checkout_cart');
        const cart = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(cart) || cart.length === 0) {
          setError('Sua sacola está vazia. Volte à loja e adicione uma peça.');
          setLoading(false);
          return;
        }
        const profileRes = await fetch('/api/user/profile', { cache: 'no-store' });
        const profileData = await profileRes.json();
        if (!profileRes.ok || !profileData.profile) throw new Error(profileData.error || 'Não foi possível carregar seu endereço.');
        if (!active) return;
        setItems(cart);
        setProfile(profileData.profile);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Erro ao carregar checkout.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [router]);

  const subtotal = items.reduce((sum, item) => sum + Number(item.product.price) * Number(item.quantity), 0);
  const shipping = profile?.address?.cep ? (subtotal >= 2500 ? 0 : (['0','1','2','3'].includes(profile.address.cep.replace(/\D/g,'')[0]) ? 48 : 85)) : 0;

  async function startPayment() {
    if (!profile || items.length === 0) return;
    setPaying(true);
    setError('');
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cep: profile.address.cep,
          items: items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            customMeasurements: item.customMeasurements,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.checkoutUrl) throw new Error(data.error || 'Não foi possível iniciar o pagamento.');
      window.location.assign(data.checkoutUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao iniciar pagamento.');
      setPaying(false);
    }
  }

  if (loading) return <main className="min-h-screen grid place-items-center text-xs uppercase tracking-[0.2em]">Carregando checkout...</main>;

  return (
    <main className="min-h-screen bg-[#faf9f6] text-black px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="font-serif text-xl tracking-[0.3em]">BYFABIA</Link>
        <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500 mt-8">Finalização segura</p>
        <h1 className="font-serif text-3xl mt-2">Resumo do pedido</h1>

        {error && <p role="alert" className="mt-5 border border-red-300 bg-red-50 text-red-800 p-3 text-sm">{error}</p>}

        {items.length > 0 && (
          <section className="bg-white border border-neutral-200 p-5 mt-6 space-y-4">
            {items.map((item, index) => (
              <div key={index} className="flex justify-between gap-4 border-b border-neutral-100 pb-3 text-sm">
                <div><p className="font-medium">{item.product.name}</p><p className="text-xs text-neutral-500">{item.size} · {item.color} · Qtd. {item.quantity}</p></div>
                <p className="whitespace-nowrap">R$ {(item.product.price * item.quantity).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
            ))}
            <div className="text-sm space-y-2">
              <div className="flex justify-between"><span>Subtotal</span><span>R$ {subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
              <div className="flex justify-between"><span>Frete estimado</span><span>{shipping === 0 ? 'Grátis' : 'R$ ' + shipping.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
              <div className="flex justify-between font-semibold text-base border-t pt-3"><span>Total</span><span>R$ {(subtotal + shipping).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
            </div>
          </section>
        )}

        {profile && (
          <section className="bg-white border border-neutral-200 p-5 mt-4">
            <div className="flex items-center justify-between gap-3"><h2 className="text-xs uppercase tracking-[0.18em] font-semibold">Entrega</h2><Link href="/perfil" className="text-xs underline">Editar perfil</Link></div>
            <p className="text-sm mt-3">{profile.name}</p>
            <p className="text-sm text-neutral-600">{profile.address.street}, {profile.address.number} {profile.address.complement}</p>
            <p className="text-sm text-neutral-600">{profile.address.neighborhood} · {profile.address.city}/{profile.address.state} · CEP {profile.address.cep}</p>
            <p className="text-xs text-neutral-500 mt-2">CPF: {profile.cpf ? '•••.•••.•••-••' : 'Não cadastrado'}</p>
          </section>
        )}

        <section className="bg-white border border-neutral-200 p-5 mt-4">
          <h2 className="text-xs uppercase tracking-[0.18em] font-semibold">Pagamento</h2>
          <p className="text-sm text-neutral-600 mt-2">Você será direcionado ao ambiente seguro do Mercado Pago. As opções Pix e cartão disponíveis serão apresentadas por lá.</p>
          <button type="button" onClick={startPayment} disabled={paying || items.length === 0 || !profile} className="w-full h-12 bg-black text-white text-xs uppercase tracking-[0.2em] mt-5 disabled:opacity-50">
            {paying ? 'CONECTANDO AO MERCADO PAGO...' : 'IR PARA PAGAMENTO'}
          </button>
          <p className="text-[10px] text-neutral-500 mt-3 text-center">O pedido só será marcado como pago após confirmação do Mercado Pago.</p>
        </section>
      </div>
    </main>
  );
}
