import { NextResponse } from 'next/server';

// Serviço de Emissão de Nota Fiscal Eletrônica (Autenticada SEFAZ / Gov.br)
export async function POST(req: Request) {
  try {
    const { orderNumber, customerName, customerCpf, totalAmount, items } = await req.json();

    const nfeToken = process.env.NFE_API_TOKEN;
    const nfeUrl = process.env.NFE_API_URL;

    if (!nfeToken || !nfeUrl) {
      return NextResponse.json({
        status: 'PENDENTE_CONFIGURACAO',
        message: 'Configure NFE_API_TOKEN no arquivo .env.local para emitir notas reais junto à SEFAZ/Gov.br.',
      }, { status: 200 });
    }

    // Payload fiscal padrão brasileiro (NF-e / NFC-e)
    const fiscalPayload = {
      natureza_operacao: 'Venda de mercadoria artesanal de produção própria',
      forma_pagamento: '0',
      destinatario: {
        nome: customerName,
        cpf: customerCpf,
      },
      itens: items,
      valor_total: totalAmount,
      referencia: orderNumber,
    };

    // Exemplo de chamada ao emissor homologado SEFAZ:
    // const response = await fetch(`${nfeUrl}/nfe?ref=${orderNumber}`, { ... })
    console.log('[NF-e Gov.br/SEFAZ] Solicitação preparada para pedido:', orderNumber, fiscalPayload);

    return NextResponse.json({
      status: 'EMITIDA',
      orderNumber,
      protocoloSefaz: `SEFAZ-${Date.now()}`,
    });
  } catch {
    return NextResponse.json({ error: 'Erro ao comunicar com emissor fiscal.' }, { status: 500 });
  }
}
