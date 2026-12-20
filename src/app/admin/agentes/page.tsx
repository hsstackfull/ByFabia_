'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bot, CircleAlert, Clock3, Plus, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';

type Agent = { id: string; name: string; title: string; description: string; responsibilities: string[]; color: string };
type Task = { id: string; title: string; description: string; agentId: string; agentName: string; status: string; priority: string; actionScope: string; needsApproval: boolean; createdAt: string; result?: string };
type AuditEntry = { id: string; actorEmail: string; action: string; taskId: string; agentId: string; details: string; createdAt: string };
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type IntegrationStatus = { configured: boolean; method: string };

const statusLabels: Record<string, string> = {
  awaiting_approval: 'Aguardando aprovação', queued: 'Na fila', in_progress: 'Em andamento', blocked: 'Bloqueada', completed: 'Concluída', failed: 'Falhou', rejected: 'Rejeitada', cancelled: 'Cancelada',
};
const priorityLabels: Record<string, string> = { low: 'Baixa', normal: 'Normal', high: 'Alta', critical: 'Crítica' };
const scopeLabels: Record<string, string> = { analysis: 'Análise', read: 'Somente leitura', code_change: 'Alteração de código', data_change: 'Alteração de dados', deployment: 'Publicação', payment: 'Pagamentos' };
const auditLabels: Record<string, string> = { task_created: 'Demanda criada', task_approved: 'Demanda aprovada', task_rejected: 'Demanda rejeitada', task_cancelled: 'Demanda cancelada', task_started: 'Execução iniciada', task_completed: 'Execução concluída', task_failed: 'Execução falhou' };

export default function AgentCommandCenterPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([{ role: 'assistant', content: 'Olá! Sou Atlas, coordenador da equipe ByFabia. Conte o que você precisa organizar. Posso analisar a solicitação e registrar uma demanda para o agente adequado.' }]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [integrations, setIntegrations] = useState<Record<string, IntegrationStatus>>({});
  const [modelName, setModelName] = useState('alibaba/qwen3-coder-30b-a3b');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [agentId, setAgentId] = useState('coordinator');
  const [priority, setPriority] = useState('normal');
  const [actionScope, setActionScope] = useState('analysis');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/agents', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Falha ao carregar os agentes.');
      setAgents(data.agents || []);
      setTasks(data.tasks || []);
      const statusResponse = await fetch('/api/admin/agents/status', { cache: 'no-store' });
      if (statusResponse.ok) { const statusData = await statusResponse.json(); setIntegrations(statusData.integrations || {}); setModelName(statusData.model || 'alibaba/qwen3-coder-30b-a3b'); }
      const auditResponse = await fetch('/api/admin/agents/audit', { cache: 'no-store' });
      if (auditResponse.ok) { const auditData = await auditResponse.json(); setAudit(auditData.entries || []); }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar a central.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const response = await fetch('/api/admin/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, agentId, priority, actionScope }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível registrar a demanda.');
      setNotice(data.message || 'Demanda registrada.');
      setTitle('');
      setDescription('');
      setActionScope('analysis');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao registrar demanda.');
    } finally {
      setSaving(false);
    }
  }

  async function sendToAtlas(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = chatInput.trim();
    if (!message || chatSending) return;
    setChatMessages((current) => [...current, { role: 'user', content: message }]);
    setChatInput('');
    setChatSending(true);
    setError('');
    try {
      const response = await fetch('/api/admin/agents/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Atlas não conseguiu processar a mensagem.');
      setChatMessages((current) => [...current, { role: 'assistant', content: data.assistantMessage || 'Solicitação processada.' }]);
      if (data.task) { setNotice('Atlas registrou a demanda "' + data.task.title + '". Status: ' + (statusLabels[data.task.status] || data.task.status) + '.'); await load(); }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha na comunicação com Atlas.';
      setError(message);
      setChatMessages((current) => [...current, { role: 'assistant', content: 'Não consegui concluir a solicitação: ' + message }]);
    } finally { setChatSending(false); }
  }
  async function reviewTask(taskId: string, action: 'approve' | 'reject' | 'cancel') {
    const reason = action === 'approve' ? 'Aprovado pelo administrador.' : window.prompt('Informe o motivo (opcional):') || '';
    if (action !== 'approve' && !window.confirm(action === 'reject' ? 'Rejeitar esta demanda?' : 'Cancelar esta demanda?')) return;
    try {
      const response = await fetch('/api/admin/agents/' + taskId, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível revisar a demanda.');
      setNotice(data.message || 'Revisão registrada.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao revisar demanda.');
    }
  }

  async function executeTask(taskId: string) {
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/agents/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível executar a tarefa.');
      setNotice('Relatório de ' + (data.agentName || 'agente') + ' concluído e salvo no histórico.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao executar a tarefa.');
      await load();
    }
  }

  const queuedCount = tasks.filter((task) => task.status === 'queued').length;
  const completedCount = tasks.filter((task) => task.status === 'completed').length;

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#171717]">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div>
            <Link href="/admin" className="mb-2 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-500 hover:text-black"><ArrowLeft size={14}/> Voltar ao painel</Link>
            <div className="flex items-center gap-3"><Bot size={25}/><div><p className="text-[10px] uppercase tracking-[0.25em] text-neutral-500">BYFABIA • ADMINISTRAÇÃO</p><h1 className="font-serif text-2xl tracking-wide">AI Command Center</h1></div></div>
          </div>
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border border-neutral-300 bg-white px-4 py-2 text-xs uppercase tracking-wider hover:border-black disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> Atualizar</button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
        <section className="grid gap-3 sm:grid-cols-4">
          <div className="border border-neutral-200 bg-white p-5"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Agentes configurados</p><p className="mt-2 text-3xl font-light">{agents.length || 8}</p></div>
          <div className="border border-neutral-200 bg-white p-5"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Demandas na fila</p><p className="mt-2 text-3xl font-light">{queuedCount}</p></div>
          <div className="border border-neutral-200 bg-white p-5"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Aguardando aprovação</p><p className="mt-2 text-3xl font-light">{tasks.filter((task) => task.status === 'awaiting_approval').length}</p></div><div className="border border-neutral-200 bg-white p-5"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Demandas concluídas</p><p className="mt-2 text-3xl font-light">{completedCount}</p></div>
        </section>

        {error && <div role="alert" className="flex items-center gap-2 border border-red-200 bg-red-50 p-4 text-sm text-red-800"><CircleAlert size={17}/>{error}</div>}
        {notice && <div role="status" className="border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}

        <section className="overflow-hidden border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <div><p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">Coordenador inteligente</p><h2 className="mt-1 flex items-center gap-2 font-serif text-xl"><Sparkles size={18}/> Atlas</h2></div>
            <span className="border border-emerald-200 bg-emerald-50 px-3 py-1 text-[9px] uppercase tracking-widest text-emerald-800">Assistente IA</span>
          </div>
          <div className="max-h-80 space-y-3 overflow-y-auto bg-[#fafaf9] p-4" aria-live="polite">
            {chatMessages.map((message, index) => <div key={index} className={message.role === "user" ? "ml-auto max-w-[85%] bg-black px-4 py-3 text-sm text-white" : "mr-auto max-w-[90%] border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-800"}>
              <p className="mb-1 text-[9px] uppercase tracking-widest opacity-60">{message.role === "user" ? "Você" : "Atlas"}</p><p className="whitespace-pre-wrap leading-6">{message.content}</p>
            </div>)}
            {chatSending && <div className="text-xs text-neutral-500">Atlas está analisando sua solicitação...</div>}
          </div>
          <form onSubmit={sendToAtlas} className="flex gap-2 border-t border-neutral-200 p-3">
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} maxLength={3000} placeholder="Ex.: peça ao agente de segurança para revisar o checkout..." className="min-w-0 flex-1 border border-neutral-300 px-3 py-3 text-sm outline-none focus:border-black" disabled={chatSending}/>
            <button type="submit" disabled={chatSending || chatInput.trim().length < 2} className="bg-black px-4 py-3 text-[10px] uppercase tracking-widest text-white disabled:opacity-40">{chatSending ? "Enviando" : "Enviar"}</button>
          </form>
          <p className="border-t border-neutral-100 px-4 py-2 text-[10px] leading-4 text-neutral-500">Demandas de análise e leitura podem ser executadas pelos agentes e gerar relatórios salvos. Alterações de código, banco, pagamentos e publicação continuam exigindo aprovação e não são executadas por este motor.</p>
        </section>
        <section className="border border-neutral-200 bg-white p-5">
          <div className="mb-4"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Conexões do sistema</p><h2 className="mt-1 font-serif text-xl">Integrações</h2><p className="mt-1 text-xs text-neutral-500">Credenciais são verificadas no servidor; nenhum segredo é exibido no painel.</p></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {([{ id: "aiGateway", name: "Vercel AI Gateway" }, { id: "github", name: "GitHub" }, { id: "vercel", name: "Vercel API" }, { id: "database", name: "MongoDB" }] as const).map((item) => { const status = integrations[item.id]; return <div key={item.id} className="border border-neutral-200 p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium">{item.name}</p><span className={status?.configured ? "text-[9px] uppercase tracking-wider text-emerald-700" : "text-[9px] uppercase tracking-wider text-amber-700"}>{status?.configured ? "Conectado" : "Pendente"}</span></div><p className="mt-2 text-[10px] text-neutral-500">{status?.method === "vercel_oidc" ? "Autenticação OIDC" : status?.method === "api_key" ? "AI Gateway API Key" : status?.method === "server_token" ? "Token somente no servidor" : status?.method === "mongodb" ? "Conexão de banco" : "Aguardando configuração"}</p></div>; })}
          </div>
          <p className="mt-4 text-[10px] text-neutral-500">Modelo configurado: <span className="font-mono">{modelName}</span></p>
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">Equipe especializada</p><h2 className="mt-1 font-serif text-xl">Agentes da operação</h2></div><button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 bg-black px-4 py-3 text-[10px] uppercase tracking-widest text-white hover:bg-neutral-800"><Plus size={14}/> Nova demanda</button></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {agents.map((agent) => <article key={agent.id} className="border border-neutral-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center border border-neutral-200 bg-neutral-50"><Bot size={19}/></span><span className="text-[9px] uppercase tracking-widest text-emerald-700">Configurado</span></div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">{agent.title}</p><h3 className="mt-1 text-lg font-medium">{agent.name}</h3><p className="mt-2 min-h-12 text-xs leading-5 text-neutral-600">{agent.description}</p>
              <ul className="mt-4 space-y-2 border-t border-neutral-100 pt-4">{agent.responsibilities.map((item) => <li key={item} className="flex gap-2 text-[11px] text-neutral-600"><span className="text-emerald-700">•</span>{item}</li>)}</ul>
              <button onClick={() => { setAgentId(agent.id); setShowForm(true); }} className="mt-5 w-full border border-neutral-300 px-3 py-2 text-[10px] uppercase tracking-widest hover:border-black">Atribuir demanda</button>
            </article>)}
          </div>
        </section>

        <section className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4"><div><p className="text-[10px] uppercase tracking-widest text-neutral-500">Histórico operacional</p><h2 className="mt-1 font-serif text-xl">Fila de demandas</h2></div><span className="text-xs text-neutral-500">{tasks.length} registros</span></div>
          {loading ? <p className="p-6 text-sm text-neutral-500">Carregando demandas...</p> : tasks.length === 0 ? <div className="p-10 text-center"><Clock3 className="mx-auto text-neutral-400" size={25}/><p className="mt-3 text-sm">Nenhuma demanda registrada ainda.</p><p className="mt-1 text-xs text-neutral-500">Atribua a primeira atividade para começar a organizar a equipe.</p></div> : <div className="divide-y divide-neutral-100">{tasks.map((task) => <article key={task.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium">{task.title}</h3><span className="border border-neutral-200 px-2 py-1 text-[9px] uppercase tracking-wider">{priorityLabels[task.priority] || task.priority}</span></div><p className="mt-1 text-xs text-neutral-600">{task.agentName} · {task.description}</p><p className="mt-2 text-[10px] uppercase tracking-wider text-neutral-500">Escopo: {scopeLabels[task.actionScope] || task.actionScope}</p><p className="mt-2 text-[10px] text-neutral-400">{new Date(task.createdAt).toLocaleString('pt-BR')}</p>{task.result && <div className="mt-3 whitespace-pre-wrap border border-emerald-100 bg-emerald-50/50 p-3 text-xs leading-5 text-neutral-700"><p className="mb-2 text-[9px] font-semibold uppercase tracking-widest text-emerald-800">Relatório do agente</p>{task.result}</div>}</div><div className="flex flex-wrap items-center gap-2"><span className="w-fit border border-neutral-200 px-3 py-1.5 text-[10px] uppercase tracking-wider">{statusLabels[task.status] || task.status}</span>{task.status === 'queued' && ['analysis','read'].includes(task.actionScope) && <button onClick={() => void executeTask(task.id)} className="border border-black bg-black px-3 py-1.5 text-[10px] uppercase tracking-wider text-white">Executar agente</button>}{task.status === 'awaiting_approval' && <><button onClick={() => void reviewTask(task.id, 'approve')} className="border border-emerald-700 px-3 py-1.5 text-[10px] uppercase tracking-wider text-emerald-800 hover:bg-emerald-50">Aprovar</button><button onClick={() => void reviewTask(task.id, 'reject')} className="border border-red-300 px-3 py-1.5 text-[10px] uppercase tracking-wider text-red-700 hover:bg-red-50">Rejeitar</button></>}{!['completed','failed','rejected','cancelled'].includes(task.status) && task.status !== 'awaiting_approval' && <button onClick={() => void reviewTask(task.id, 'cancel')} className="border border-neutral-300 px-3 py-1.5 text-[10px] uppercase tracking-wider">Cancelar</button>}</div></article>)}</div>}
        </section>

        <section className="border border-neutral-200 bg-white">
          <div className="border-b border-neutral-200 px-5 py-4"><p className="text-[10px] uppercase tracking-widest text-neutral-500">Rastreabilidade</p><h2 className="mt-1 font-serif text-xl">Trilha de auditoria</h2></div>
          {audit.length === 0 ? <p className="p-5 text-xs text-neutral-500">Nenhum evento registrado.</p> : <div className="divide-y divide-neutral-100">{audit.map((entry) => <div key={entry.id} className="grid gap-1 px-5 py-3 sm:grid-cols-[1fr_auto]"><div><p className="text-xs font-medium">{auditLabels[entry.action] || entry.action}</p><p className="mt-1 text-[11px] text-neutral-500">{entry.actorEmail} · {entry.agentId} · {entry.details}</p></div><time className="text-[10px] text-neutral-400">{new Date(entry.createdAt).toLocaleString('pt-BR')}</time></div>)}</div>}
        </section>

        <div className="flex items-start gap-3 border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950"><ShieldCheck size={17} className="mt-0.5 shrink-0"/><p><strong>Execução controlada:</strong> o motor atual executa tarefas de análise e leitura, salvando relatórios no histórico. Ele não altera código, banco de produção, pagamentos ou deployments. Essas operações exigem aprovação e integração específica com ferramentas autorizadas.</p></div>
      </div>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="task-title" className="w-full max-w-lg border border-neutral-200 bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-widest text-neutral-500">Distribuição de trabalho</p><h2 id="task-title" className="mt-1 font-serif text-xl">Nova demanda</h2></div><button onClick={() => setShowForm(false)} aria-label="Fechar"><X size={19}/></button></div>
          <form onSubmit={createTask} className="space-y-4">
            <label className="block text-xs">Agente responsável<select value={agentId} onChange={(event) => setAgentId(event.target.value)} className="mt-1 w-full border border-neutral-300 bg-white p-3">{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.title} — {agent.name}</option>)}</select></label>
            <label className="block text-xs">Título<input required minLength={3} maxLength={140} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full border border-neutral-300 p-3" placeholder="Ex.: Revisar fluxo de checkout"/></label>
            <label className="block text-xs">Descrição<textarea required minLength={5} maxLength={3000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 w-full resize-y border border-neutral-300 p-3" placeholder="Descreva o resultado esperado e os limites da tarefa."/></label>
            <label className="block text-xs">Tipo de ação<select value={actionScope} onChange={(event) => setActionScope(event.target.value)} className="mt-1 w-full border border-neutral-300 bg-white p-3"><option value="analysis">Análise (sem alteração)</option><option value="read">Somente leitura</option><option value="code_change">Alteração de código (exige aprovação)</option><option value="data_change">Alteração de dados (exige aprovação)</option><option value="deployment">Publicação (exige aprovação)</option><option value="payment">Pagamentos (exige aprovação)</option></select></label>
            <label className="block text-xs">Prioridade<select value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-1 w-full border border-neutral-300 bg-white p-3"><option value="low">Baixa</option><option value="normal">Normal</option><option value="high">Alta</option><option value="critical">Crítica</option></select></label>
            <p className="border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-950">Alterações de código, dados, publicação e pagamentos ficam bloqueadas até aprovação administrativa. Aprovar libera a demanda para a fila, mas não executa uma ação externa nesta versão.</p><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="border border-neutral-300 px-4 py-3 text-[10px] uppercase tracking-widest">Cancelar</button><button type="submit" disabled={saving} className="bg-black px-5 py-3 text-[10px] uppercase tracking-widest text-white disabled:opacity-50">{saving ? 'Registrando...' : 'Registrar demanda'}</button></div>
          </form>
        </section>
      </div>}
    </main>
  );
}
