# Integração ECC — ByFabia

A ByFabia adota um conjunto selecionado de playbooks de engenharia do projeto
[affaan-m/ECC](https://github.com/affaan-m/ECC), com licença MIT. O conteúdo foi
adaptado para o runtime próprio dos agentes da ByFabia (Next.js + AI Gateway);
não é uma instalação do plugin nativo Claude Code/Codex nem uma cópia integral
das 329 skills do ECC.

## Fonte e atribuição

- Projeto upstream: https://github.com/affaan-m/ECC
- Licença upstream: MIT — https://github.com/affaan-m/ECC/blob/main/LICENSE
- Habilidades consultadas:
  - `skills/agent-architecture-audit/SKILL.md`
  - `skills/agent-security-hardening/SKILL.md`
  - `skills/security-review/SKILL.md`
  - `skills/agent-runtime-gateway-smoke-test/SKILL.md`
  - `skills/ai-regression-testing/SKILL.md`
  - `skills/e2e-testing/SKILL.md`
  - `skills/deployment-patterns/SKILL.md`
  - `skills/accessibility/SKILL.md`
  - `skills/api-design/SKILL.md`
  - `skills/coding-standards/SKILL.md`
  - `skills/backend-patterns/SKILL.md`

## Como funciona nesta aplicação

O arquivo `src/lib/agents/ecc-guidance.ts` contém instruções adaptadas por papel.
Elas são adicionadas às mensagens de sistema nas execuções coordenadas, nas tarefas
individuais, no Atlas conversacional e no monitoramento agendado.

| Agente ByFabia | Playbooks / foco |
|---|---|
| Atlas | Auditoria das camadas do runtime, evidência, orquestração e persistência |
| Forge | Revisão de branches, commits, diffs e PRs |
| Pulse | Estado de deploy, smoke checks, falhas transitórias e rollback |
| Auré | Acessibilidade, semântica e navegação |
| Nexus | Engenharia de API, validação, tipos e erros |
| Sentinel | Limites de confiança, menor privilégio, autorização e segredos |
| Verifier | Testes independentes, regressão de IA e E2E em ambiente isolado |
| Vault | Integridade, atomicidade, índices e migrações |

## Limites de segurança

- Os playbooks orientam o modelo; **não concedem permissões de ferramenta**.
- A autorização real continua nos handlers do servidor.
- Análise continua somente leitura. Alterações, dados, pagamentos e publicação
  precisam dos fluxos específicos e aprovações existentes.
- O agente não pode declarar testes, scans, consultas ao banco ou deploys sem
  evidência observável.
- O conteúdo ECC não substitui auditoria de segurança da aplicação, testes reais
  nem controles determinísticos.

## Atualização

Para atualizar os playbooks, compare primeiro os arquivos upstream listados acima,
revise diferenças e adapte apenas as partes compatíveis com o stack e a versão de
Next.js da ByFabia. Não copie indiscriminadamente skills para outras linguagens,
plataformas ou ferramentas.
