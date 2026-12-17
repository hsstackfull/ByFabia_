import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { getCurrentAdmin } from '@/lib/admin-auth';
import { connectDB } from '@/lib/mongodb';
import AgentTaskModel from '@/models/AgentTask';
import { AGENTS, getAgent } from '@/lib/agents/registry';

const AgentTask = AgentTaskModel as unknown as Model<any>;
const taskSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(3000),
  agentId: z.enum(['coordinator', 'github', 'vercel', 'design', 'engineering', 'security', 'qa', 'database']),
  priority: z.enum(['low', 'normal', 'high', 'critical']).default('normal'),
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
      .select('title description agentId status priority createdBy result createdAt updatedAt')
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
        createdBy: task.createdBy,
        result: task.result || '',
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
    const parsed = taskSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: 'Informe título, descrição, agente e prioridade válidos.' }, { status: 400 });

    const db = await connectDB();
    if (!db) return NextResponse.json({ error: 'Banco de dados indisponível.' }, { status: 503 });

    const task = await AgentTask.create({
      ...parsed.data,
      status: 'queued',
      createdBy: admin.email.toLowerCase(),
    });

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
      message: 'Demanda registrada na fila. A execução automática dos agentes será ativada na próxima etapa.',
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Não foi possível registrar a demanda.' }, { status: 500 });
  }
}
