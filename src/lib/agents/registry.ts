export type AgentId =
  | 'coordinator'
  | 'github'
  | 'vercel'
  | 'design'
  | 'engineering'
  | 'security'
  | 'qa'
  | 'database';

export type AgentDefinition = {
  id: AgentId;
  name: string;
  title: string;
  description: string;
  responsibilities: string[];
  color: string;
};

export const AGENTS: AgentDefinition[] = [
  { id: 'coordinator', name: 'Atlas', title: 'Coordenador', description: 'Organiza demandas, prioridades e dependências da equipe.', responsibilities: ['Classificar solicitações', 'Distribuir tarefas', 'Consolidar entregas'], color: 'violet' },
  { id: 'github', name: 'Forge', title: 'GitHub', description: 'Cuida do repositório, branches, commits e pull requests.', responsibilities: ['Branches e commits', 'Revisão de alterações', 'Pull requests e histórico'], color: 'slate' },
  { id: 'vercel', name: 'Pulse', title: 'Vercel', description: 'Acompanha builds, ambientes, logs e deployments.', responsibilities: ['Builds Preview', 'Logs e diagnósticos', 'Configuração de ambientes'], color: 'black' },
  { id: 'design', name: 'Auré', title: 'Design UI/UX', description: 'Mantém a identidade visual e a experiência da loja.', responsibilities: ['Design responsivo', 'Acessibilidade visual', 'Consistência de componentes'], color: 'pink' },
  { id: 'engineering', name: 'Nexus', title: 'Engenharia', description: 'Cuida da arquitetura Next.js, APIs e integrações.', responsibilities: ['Páginas e componentes', 'APIs e integrações', 'Qualidade da arquitetura'], color: 'blue' },
  { id: 'security', name: 'Sentinel', title: 'Segurança', description: 'Audita autenticação, autorização, dados e pagamentos.', responsibilities: ['Autenticação e permissões', 'LGPD e dados pessoais', 'Pagamentos e webhooks'], color: 'emerald' },
  { id: 'qa', name: 'Verifier', title: 'Testes / QA', description: 'Valida fluxos, regressões e critérios de aceite.', responsibilities: ['Testes funcionais', 'Regressão', 'Critérios de liberação'], color: 'amber' },
  { id: 'database', name: 'Vault', title: 'Banco de Dados', description: 'Cuida de MongoDB, modelos, integridade e desempenho.', responsibilities: ['Modelos e consultas', 'Integridade dos pedidos', 'Backups e desempenho'], color: 'cyan' },
];

export function getAgent(id: string) {
  return AGENTS.find((agent) => agent.id === id) || null;
}
