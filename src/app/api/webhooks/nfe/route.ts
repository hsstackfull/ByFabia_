import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';

function hasValidInternalSecret(req: Request): boolean {
  const configured = process.env.NFE_WEBHOOK_SECRET;
  const supplied = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  if (!configured || !supplied) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!hasValidInternalSecret(req)) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  if (!process.env.NFE_API_TOKEN || !process.env.NFE_API_URL) {
    return NextResponse.json({
      status: 'PENDENTE_CONFIGURACAO',
      message: 'Integração com um emissor fiscal homologado ainda não está configurada.',
    }, { status: 503 });
  }

  // Não declarar uma NF-e como emitida sem enviar a solicitação ao provedor
  // fiscal e validar a autorização/protocolo oficial retornado por ele.
  return NextResponse.json({
    status: 'INTEGRACAO_NAO_IMPLEMENTADA',
    message: 'O provedor fiscal está configurado, mas o fluxo de emissão e validação ainda precisa ser implementado.',
  }, { status: 501 });
}
