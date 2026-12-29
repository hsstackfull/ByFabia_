import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { readJsonBody } from '@/lib/request-body';
import { connectDB } from '@/lib/mongodb';
import AgentTaskModel from '@/models/AgentTask';
import AgentAuditLogModel from '@/models/AgentAuditLog';
import { AGENTS, getAgent } from '@/lib/agents/registry';

const AgentTask = AgentTaskModel as unknown as Model<any>;
const AgentAuditLog = AgentAuditLogModel as unknown as Model<any>;
const taskSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(3000),
  agentId: z.enum(['coordinator', 'github', 'vercel', 'design', 'engineering', 'security', 'qa', 'database', 'commerce', 'payments', 'shipping', 'identity', 'frontend', 'backend', 'performance', 'seo', 'accessibility', 'observability', 'compliance', 'content']),
  priority: z.enum(['low', 'normal', 'high', 'critical']).default('normal'),
  actionScope: z.enum(['analysis', 'read', 'code_change', 'data_change', 'deployment', 'payment']).default('analysis'),
}).strict();

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });

  try {
    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });
    const tasks = await AgentTask.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .select('title description agentId status priority actionScope needsApproval createdBy result reviewedBy reviewedAt reviewReason runGroupId createdAt updatedAt')
      .lean()
      .exec();

    return NextResponse.json({
      agents: AGENTS,
      tasks: tasks.map((task: any) => ({
        id: String(task._id),
        title: task.title,
        description: task.description,
        agentId: task.agentId,
        agentName: getAgent(task.agentId)?.name || task.agentId,
        status: task.status,
        priority: task.priority,
        actionScope: task.actionScope || 'analysis',
        needsApproval: Boolean(task.needsApproval),
        reviewedBy: task.reviewedBy || '',
        reviewedAt: task.reviewedAt || null,
        reviewReason: task.reviewReason || '',
        createdBy: task.createdBy,
        result: task.result || '',
        runGroupId: task.runGroupId || '',
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar a central de agentes.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });

  try {
    const body = await readJsonBody(req, 8 * 1024);
    if (!body.ok) return NextResponse.json({ error: body.reason === 'too_large' ? 'Solicitação muito grande.' : 'JSON inválido.' }, { status: body.reason === 'too_large' ? 413 : 400 });
    const parsed = taskSchema.safeParse(body.value);
    if (!parsed.success) return NextResponse.json({ error: 'Informe título, descrição, agente e prioridade válidos.' }, { status: 400 });

    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });

    const task = await AgentTask.create({
      ...parsed.data,
      needsApproval: ['code_change', 'data_change', 'deployment', 'payment'].includes(parsed.data.actionScope),
      status: ['code_change', 'data_change', 'deployment', 'payment'].includes(parsed.data.actionScope) ? 'awaiting_approval' : 'queued',
      createdBy: admin.email.toLowerCase(),
    });

    await AgentAuditLog.create({ actorEmail: admin.email, action: 'task_created', taskId: task._id, agentId: task.agentId, details: 'Escopo: ' + task.actionScope });

    return NextResponse.json({
      ok: true,
      task: {
        id: String(task._id),
        title: task.title,
        agentId: task.agentId,
        status: task.status,
        priority: task.priority,
        createdAt: task.createdAt,
      },
      message: task.status === 'awaiting_approval' ? 'Demanda registrada e aguardando aprovação administrativa.' : 'Demanda registrada na fila. A execução automática será ativada após conectar o motor de agentes.',
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Não foi possível registrar a demanda.' }, { status: 500 });
  }
}
