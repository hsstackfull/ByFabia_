type JsonRecord = Record<string, any>;

const GITHUB_REPO = 'hsstackfull/ByFabia_';
const VERCEL_PROJECT_ID = process.env.BYFABIA_VERCEL_PROJECT_ID || 'prj_2F9X9sLWGjJjkCdY1lY2ddzDNu5E';
const VERCEL_TEAM_ID = process.env.BYFABIA_VERCEL_TEAM_ID || 'team_AViOOVvTbQzVve7pFwWtn7IV';

async function getJson(url: string, headers: Record<string, string>, label: string): Promise<JsonRecord> {
  const response = await fetch(url, {
    method: 'GET',
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw new Error(label + ' retornou HTTP ' + response.status);
  }
  return response.json() as Promise<JsonRecord>;
}

function compact(value: unknown, max = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

async function collectGitHub(): Promise<string> {
  const token = process.env.BYFABIA_GITHUB_TOKEN;
  if (!token) return 'GitHub: não conectado — variável BYFABIA_GITHUB_TOKEN ausente no servidor.';
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const base = 'https://api.github.com/repos/' + GITHUB_REPO;
  const endpoints = [
    ['repositório', base],
    ['branches', base + '/branches?per_page=10'],
    ['commits', base + '/commits?per_page=5'],
    ['pull requests abertas', base + '/pulls?state=open&per_page=10'],
  ] as const;
  const results = await Promise.all(endpoints.map(async ([label, url]) => {
    try {
      const data = await getJson(url, headers, 'GitHub (' + label + ')');
      if (label === 'repositório') {
        return 'Repositório: ' + compact(data.full_name) + '; branch padrão: ' + compact(data.default_branch) + '; privado: ' + String(Boolean(data.private)) + '; atualizado: ' + compact(data.updated_at);
      }
      if (label === 'branches') {
        const items = Array.isArray(data) ? data : [];
        return 'Branches: ' + (items.map((item: JsonRecord) => compact(item.name, 120)).join(', ') || 'nenhuma retornada');
      }
      if (label === 'commits') {
        const items = Array.isArray(data) ? data : [];
        return 'Commits recentes: ' + (items.map((item: JsonRecord) => compact(item.sha, 12) + ' — ' + compact(item.commit?.message, 140)).join(' | ') || 'nenhum retornado');
      }
      const items = Array.isArray(data) ? data : [];
      return 'Pull requests abertas: ' + (items.map((item: JsonRecord) => '#' + item.number + ' ' + compact(item.title, 120) + ' [' + compact(item.state) + ']').join(' | ') || 'nenhuma');
    } catch (error) {
      return label + ': não foi possível consultar — ' + (error instanceof Error ? error.message : 'erro desconhecido') + '.';
    }
  }));
  return ['Fonte consultada: GitHub REST API; repositório fixo ' + GITHUB_REPO + '.', ...results].join('\n');
}

async function collectVercel(): Promise<string> {
  const token = process.env.BYFABIA_VERCEL_TOKEN;
  if (!token) return 'Vercel: não conectado — variável BYFABIA_VERCEL_TOKEN ausente no servidor.';
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
  const query = new URLSearchParams({ projectId: VERCEL_PROJECT_ID, teamId: VERCEL_TEAM_ID, limit: '8' });
  const endpoints = [
    ['projeto', 'https://api.vercel.com/v9/projects/' + encodeURIComponent(VERCEL_PROJECT_ID) + '?teamId=' + encodeURIComponent(VERCEL_TEAM_ID)],
    ['deployments', 'https://api.vercel.com/v6/deployments?' + query.toString()],
  ] as const;
  const results = await Promise.all(endpoints.map(async ([label, url]) => {
    try {
      const data = await getJson(url, headers, 'Vercel (' + label + ')');
      if (label === 'projeto') {
        return 'Projeto: ' + compact(data.name) + '; framework: ' + compact(data.framework) + '; região padrão: ' + compact(data.serverlessFunctionRegion);
      }
      const items = Array.isArray(data.deployments) ? data.deployments : [];
      return 'Deployments recentes: ' + (items.map((item: JsonRecord) => compact(item.state) + ' | ' + compact(item.target || 'preview') + ' | ' + compact(item.meta?.githubCommitRef || item.gitSource?.ref) + ' | ' + compact(item.meta?.githubCommitSha || item.meta?.githubCommitMessage, 100) + ' | ' + compact(item.url, 160)).join('\n') || 'nenhum deployment retornado');
    } catch (error) {
      return label + ': não foi possível consultar — ' + (error instanceof Error ? error.message : 'erro desconhecido') + '.';
    }
  }));
  return ['Fonte consultada: Vercel REST API; projeto fixo ' + VERCEL_PROJECT_ID + '.', ...results].join('\n');
}

/**
 * Read-only integrations for the ByFabia agent workspace.
 * No write, deploy, payment, database mutation, or secret values are exposed to the model.
 */
export async function collectAgentContext(agentId: string): Promise<{ context: string; sources: string[] }> {
  if (agentId === 'github') {
    const context = await collectGitHub();
    return { context, sources: ['GitHub REST API (somente leitura)'] };
  }
  if (agentId === 'vercel') {
    const context = await collectVercel();
    return { context, sources: ['Vercel REST API (somente leitura)'] };
  }
  return {
    context: 'Nenhuma integração externa foi consultada para este agente. Forge (GitHub) e Pulse (Vercel) são as integrações de leitura habilitadas nesta etapa.',
    sources: [],
  };
}
