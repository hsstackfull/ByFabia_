export type AgentId =
  | 'coordinator' | 'github' | 'vercel' | 'design' | 'engineering' | 'security' | 'qa' | 'database'
  | 'commerce' | 'payments' | 'shipping' | 'identity' | 'frontend' | 'backend' | 'performance'
  | 'seo' | 'accessibility' | 'observability' | 'compliance' | 'content';

export type AgentDefinition = {
  id: AgentId;
  name: string;
  title: string;
  description: string;
  responsibilities: string[];
  color: string;
};

export const AGENTS: AgentDefinition[] = [
  { id: 'coordinator', name: 'Atlas', title: 'Auditor-chefe e supervisor independente', description: 'Supervisiona os outros 19 agentes, cobra evidências, identifica omissões e contradições, devolve relatórios incorretos para correção e só aprova entregas que atendam aos critérios.', responsibilities: ['Distribuir e acompanhar 19 especialidades', 'Revisar evidências, testes e resultados de cada agente', 'Reprovar relatórios sem prova e solicitar correções', 'Consolidar riscos, responsáveis e critérios de liberação'], color: 'violet' },
  { id: 'github', name: 'Forge', title: 'GitHub e controle de versão', description: 'Audita branches, commits, pull requests, diffs, histórico e proteção de branches.', responsibilities: ['Revisar diffs e histórico', 'Verificar PRs e checks', 'Propor commits pequenos e reversíveis'], color: 'slate' },
  { id: 'vercel', name: 'Pulse', title: 'Vercel e deploys', description: 'Investiga builds, previews, produção, logs, variáveis configuradas e regressões de implantação.', responsibilities: ['Diagnosticar falhas de build', 'Conferir commit e ambiente implantado', 'Executar checklist de smoke test e rollback'], color: 'black' },
  { id: 'design', name: 'Auré', title: 'Design e experiência de compra', description: 'Revisa identidade visual, jornada de compra, consistência e usabilidade.', responsibilities: ['Coerência visual e componentes', 'Jornada de compra', 'Responsividade e mensagens de erro'], color: 'pink' },
  { id: 'engineering', name: 'Nexus', title: 'Arquitetura e engenharia', description: 'Revisa arquitetura Next.js, integrações, dependências, padrões e qualidade de implementação.', responsibilities: ['Arquitetura e dependências', 'Integrações e contratos', 'Manutenibilidade e revisão técnica'], color: 'blue' },
  { id: 'security', name: 'Sentinel', title: 'Segurança da aplicação', description: 'Audita ameaças, autenticação, autorização, validação, segredos e superfície de ataque.', responsibilities: ['Modelagem de ameaças', 'Autenticação e autorização', 'Vulnerabilidades e mitigação'], color: 'emerald' },
  { id: 'qa', name: 'Verifier', title: 'Qualidade e testes', description: 'Define e executa validações reproduzíveis e investiga regressões.', responsibilities: ['Testes unitários e integração', 'Testes E2E e regressão', 'Evidências e critérios de aceite'], color: 'amber' },
  { id: 'database', name: 'Vault', title: 'MongoDB e integridade', description: 'Audita modelos, índices, consultas, integridade, concorrência e recuperação.', responsibilities: ['Modelos e validação de dados', 'Índices e desempenho', 'Consistência, backup e recuperação'], color: 'cyan' },
  { id: 'commerce', name: 'Cartwright', title: 'Catálogo, carrinho e pedidos', description: 'Audita catálogo, variantes, carrinho, estoque e ciclo de vida dos pedidos.', responsibilities: ['Produtos e variantes', 'Carrinho e totais', 'Estoque e ciclo de pedidos'], color: 'orange' },
  { id: 'payments', name: 'PayGuard', title: 'Pagamentos e antifraude', description: 'Revisa Mercado Pago, Pix, cartões, webhooks, idempotência e reconciliação.', responsibilities: ['Assinatura e validação de webhooks', 'Idempotência e estados de pagamento', 'Conciliação, estorno e antifraude'], color: 'green' },
  { id: 'shipping', name: 'Rota', title: 'Frete e logística', description: 'Revisa CEP, cálculo de frete, prazos, rastreio e comunicação logística.', responsibilities: ['Validação de endereços e CEP', 'Regras de frete e prazos', 'Rastreamento e transparência'], color: 'teal' },
  { id: 'identity', name: 'Keymaster', title: 'Identidade e contas', description: 'Revisa cadastro, login, sessões, recuperação de conta, OTP e OAuth.', responsibilities: ['Cadastro e login', 'Sessões, cookies e OAuth', 'OTP e recuperação de conta'], color: 'indigo' },
  { id: 'frontend', name: 'Pixel', title: 'Frontend e componentes', description: 'Revisa React, Next.js client/server boundaries, formulários, estado e erros de interface.', responsibilities: ['Componentes e estado', 'Formulários e validação', 'Erros de hidratação e navegação'], color: 'fuchsia' },
  { id: 'backend', name: 'API Smith', title: 'APIs e integrações backend', description: 'Revisa rotas, contratos HTTP, validação de entrada, idempotência e tratamento de falhas.', responsibilities: ['Contratos e status HTTP', 'Limites de payload e rate limit', 'Tratamento de erros e timeouts'], color: 'sky' },
  { id: 'performance', name: 'Nitro', title: 'Performance e Core Web Vitals', description: 'Investiga tamanho de bundles, carregamento, imagens, cache, consultas e latência.', responsibilities: ['LCP, INP e CLS', 'Cache e otimização de assets', 'Latência de APIs e banco'], color: 'yellow' },
  { id: 'seo', name: 'Beacon', title: 'SEO e descoberta', description: 'Revisa metadados, indexação, sitemap, robots, dados estruturados e conteúdo indexável.', responsibilities: ['Metadata e canonical', 'Sitemap e robots', 'Dados estruturados e indexação'], color: 'lime' },
  { id: 'accessibility', name: 'A11y', title: 'Acessibilidade', description: 'Revisa semântica, teclado, leitores de tela, contraste, foco e formulários acessíveis.', responsibilities: ['WCAG e semântica', 'Navegação por teclado', 'Contraste, foco e anúncios de estado'], color: 'purple' },
  { id: 'observability', name: 'Watchtower', title: 'Monitoramento e observabilidade', description: 'Revisa logs, métricas, alertas, rastreabilidade, retenção e detecção de incidentes.', responsibilities: ['Logs estruturados e redigidos', 'Métricas e alertas', 'Detecção e resposta a incidentes'], color: 'rose' },
  { id: 'compliance', name: 'LGPD', title: 'Privacidade e conformidade', description: 'Revisa minimização, finalidade, retenção, direitos do titular, consentimento e exposição de dados.', responsibilities: ['Minimização e retenção', 'Direitos dos titulares', 'Privacidade por padrão e trilhas de auditoria'], color: 'stone' },
  { id: 'content', name: 'Ateliê', title: 'Conteúdo e comunicação comercial', description: 'Revisa descrições de produtos, políticas, clareza de prazos, mensagens e consistência comercial.', responsibilities: ['Descrições e informações de produto', 'Políticas e transparência', 'Mensagens transacionais'], color: 'rose' },
];

export function getAgent(id: string) {
  return AGENTS.find((agent) => agent.id === id) || null;
}
