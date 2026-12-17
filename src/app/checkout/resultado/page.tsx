'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function ResultContent() {
  const params = useSearchParams();
  const status = params.get('status');
  const order = params.get('pedido');
  const approved = status === 'success';
  const failed = status === 'failure';

  return (
    <main className="min-h-screen bg-[#faf9f6] px-4 py-16 text-black">
      <section className="max-w-xl mx-auto bg-white border border-neutral-200 p-8 text-center">
        <p className="font-serif text-xl tracking-[0.3em]">BYFABIA</p>
        <h1 className="font-serif text-2xl mt-8">{approved ? 'Pagamento em confirmação' : failed ? 'Pagamento não concluído' : 'Pagamento pendente'}</h1>
        <p className="text-sm text-neutral-600 mt-4">
          {approved
            ? 'Recebemos seu retorno do Mercado Pago. A aprovação definitiva será confirmada pelo sistema de pagamento.'
            : failed
              ? 'O pagamento não foi concluído. Seu pedido permanece pendente e você pode tentar novamente.'
              : 'O Mercado Pago ainda não confirmou o pagamento. Aguarde a atualização do pedido.'}
        </p>
        {order && <p className="text-xs mt-5 text-neutral-500">Pedido: {order}</p>}
        <Link href="/perfil" className="inline-flex mt-8 bg-black text-white px-6 py-3 text-xs uppercase tracking-[0.18em]">Acessar minha conta</Link>
        <Link href="/" className="block mt-4 text-xs underline">Voltar à loja</Link>
      </section>
    </main>
  );
}

export default function CheckoutResultPage() {
  return <Suspense fallback={<main className="p-10 text-center">Carregando...</main>}><ResultContent /></Suspense>;
}
