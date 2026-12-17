import { NextResponse } from 'next/server';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { connectDB } from '@/lib/mongodb';
import AgentAuditLogModel from '@/models/AgentAuditLog';

const AgentAuditLog = AgentAuditLogModel as unknown as Model<any>;
export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  try {
    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });
    const entries = await AgentAuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .select('actorEmail action taskId agentId details createdAt')
      .lean()
      .exec();
    return NextResponse.json({ entries: entries.map((entry: any) => ({
      id: String(entry._id),
      actorEmail: entry.actorEmail,
      action: entry.action,
      taskId: String(entry.taskId),
      agentId: entry.agentId,
      details: entry.details || '',
      createdAt: entry.createdAt,
    })) });
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar a trilha de auditoria.' }, { status: 500 });
  }
}
