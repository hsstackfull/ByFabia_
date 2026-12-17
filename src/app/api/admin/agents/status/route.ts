import { NextResponse } from 'next/server';
import { getCurrentAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });

  const hasGatewayKey = Boolean(process.env.AI_GATEWAY_API_KEY);
  const hasOidc = Boolean(req.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN);
  return NextResponse.json({
    integrations: {
      aiGateway: { configured: hasGatewayKey || hasOidc, method: hasGatewayKey ? 'api_key' : hasOidc ? 'vercel_oidc' : 'missing' },
      github: { configured: Boolean(process.env.BYFABIA_GITHUB_TOKEN), method: process.env.BYFABIA_GITHUB_TOKEN ? 'server_token' : 'missing' },
      vercel: { configured: Boolean(process.env.BYFABIA_VERCEL_TOKEN), method: process.env.BYFABIA_VERCEL_TOKEN ? 'server_token' : 'missing' },
      database: { configured: Boolean(process.env.MONGODB_URI), method: process.env.MONGODB_URI ? 'mongodb' : 'missing' },
    },
    model: process.env.AI_GATEWAY_MODEL || 'alibaba/qwen3-coder-30b-a3b',
    checkedAt: new Date().toISOString(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
