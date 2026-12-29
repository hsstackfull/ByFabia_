import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import AgentTaskModel from '@/models/AgentTask';
import AgentAuditLogModel from '@/models/AgentAuditLog';

const AgentTask = AgentTaskModel as unknown as Model<any>;
const AgentAuditLog = AgentAuditLogModel as unknown as Model<any>;
const actionSchema = z.object({
  action: z.enum(['approve', 'reject', 'cancel']),
  reason: z.string().trim().max(1000).optional().default(''),
}).strict();

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });

  const { id } = await context.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return NextResponse.json({ error: 'Identificador inválido.' }, { status: 400 });

  const body = await readJsonBody(req, 4 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
  const parsed = actionSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });

  try {
    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });

    const task = await AgentTask.findById(id).exec();
    if (!task) return NextResponse.json({ error: 'Demanda não encontrada.' }, { status: 404 });

    const { action, reason } = parsed.data;
    let nextStatus: string;
    let auditAction: string;

    if (action === 'approve') {
      if (task.status !== 'awaiting_approval') return NextResponse.json({ error: 'Somente demandas aguardando aprovação podem ser aprovadas.' }, { status: 409 });
      nextStatus = 'queued';
      auditAction = 'task_approved';
    } else if (action === 'reject') {
      if (task.status !== 'awaiting_approval') return NextResponse.json({ error: 'Somente demandas aguardando aprovação podem ser rejeitadas.' }, { status: 409 });
      nextStatus = 'rejected';
      auditAction = 'task_rejected';
    } else {
      if (['completed', 'failed', 'rejected', 'cancelled'].includes(task.status)) return NextResponse.json({ error: 'Esta demanda já foi encerrada.' }, { status: 409 });
      nextStatus = 'cancelled';
      auditAction = 'task_cancelled';
    }

    task.status = nextStatus;
    task.reviewedBy = admin.email.toLowerCase();
    task.reviewedAt = new Date();
    task.reviewReason = reason;
    await task.save();

    await AgentAuditLog.create({
      actorEmail: admin.email,
      action: auditAction,
      taskId: task._id,
      agentId: task.agentId,
      details: reason || '',
    });

    return NextResponse.json({ ok: true, status: nextStatus, message: action === 'approve' ? 'Demanda aprovada e liberada para a fila.' : action === 'reject' ? 'Demanda rejeitada.' : 'Demanda cancelada.' });
  } catch {
    return NextResponse.json({ error: 'Não foi possível atualizar a aprovação.' }, { status: 500 });
  }
}
