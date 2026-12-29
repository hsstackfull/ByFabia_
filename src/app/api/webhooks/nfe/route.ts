import { NextResponse } from 'next/server';

// A emissão fiscal real ainda não está integrada a um provedor homologado.
// Este endpoint permanece explicitamente desativado para nunca simular NF-e.
export async function POST() {
  return NextResponse.json({
    status: 'PENDENTE_INTEGRACAO',
    error: 'Emissão de NF-e não está habilitada. Nenhuma nota foi emitida.',
  }, { status: 501 });
}
