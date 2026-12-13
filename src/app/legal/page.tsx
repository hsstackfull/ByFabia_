import React from 'react';
import Link from 'next/link';

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-white text-prada-black">
      <header className="border-b border-prada-border px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-serif text-xl tracking-[0.3em]">BYFABIA</Link>
        <Link href="/" className="text-[10px] uppercase tracking-[0.2em]">VOLTAR À LOJA</Link>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12 space-y-8 text-xs leading-relaxed">
        <h1 className="font-serif text-2xl tracking-[0.2em] uppercase border-b border-black pb-4">
          TERMOS DE RESPONSABILIDADE, TROCAS E PRIVACIDADE
        </h1>

        <section className="space-y-2">
          <h2 className="uppercase tracking-[0.18em] font-semibold">1. POLÍTICA DE TROCAS E DEVOLUÇÕES (7 DIAS ÚTEIS)</h2>
          <p className="text-prada-graphite">
            Em conformidade com o Código de Defesa do Consumidor (CDC), o cliente possui o prazo de até{' '}
            <strong className="text-black">7 (sete) dias úteis</strong> corridos a contar do recebimento da peça para
            solicitar troca ou devolução por arrependimento, desde que o produto esteja intacto, sem sinais de uso e
            acompanhado de seu Passaporte Digital e etiqueta original.
          </p>
        </section>

        <section className="space-y-2 bg-prada-cream p-5 border border-prada-border">
          <h2 className="uppercase tracking-[0.18em] font-semibold">2. EXCLUSÕES DE COBERTURA E GARANTIA</h2>
          <p className="text-prada-graphite">
            Por se tratarem de peças artesanais confeccionadas com fios nobres e delicados, a garantia e o direito à
            troca <strong className="text-black">NÃO COBREM</strong> danos decorrentes de:
          </p>
          <ul className="list-disc pl-5 text-prada-graphite space-y-1">
            <li><strong className="text-black">Mau uso:</strong> fios puxados por objetos pontiagudos, joias, bolsas ou atrito indevido;</li>
            <li><strong className="text-black">Má lavagem:</strong> uso de máquina de lavar, secadora, água quente, alvejantes ou torção da trama;</li>
            <li><strong className="text-black">Manchas:</strong> contato com perfumes, cosméticos, suor excessivo, alimentos ou produtos químicos.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="uppercase tracking-[0.18em] font-semibold">3. PROTEÇÃO DE DADOS (LGPD — LEI Nº 13.709/2018)</h2>
          <p className="text-prada-graphite">
            Os dados pessoais, medidas corporais e preferências de fios coletados na plataforma BYFABIA são utilizados
            exclusivamente para confecção sob medida, emissão de Nota Fiscal Eletrônica (SEFAZ/Gov.br), entrega e
            personalização da experiência do cliente, protegidos por criptografia e controle de acesso restrito.
          </p>
        </section>

        <section className="space-y-2 border-t border-prada-border pt-4 text-prada-graphite">
          <p><strong className="text-black">Razão Social:</strong> BYFABIA ATELIÊ DE ALTA COSTURA LTDA</p>
          <p><strong className="text-black">Contato Oficial / DPO:</strong> pd.hsantos24@gmail.com</p>
        </section>
      </main>
    </div>
  );
}
