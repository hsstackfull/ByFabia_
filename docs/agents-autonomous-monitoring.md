# Monitoramento autônomo dos agentes ByFabia

## O que foi adicionado

- Um monitor agendado para executar diariamente às 09:00 (horário de Brasília).
- Sete análises independentes: Forge, Pulse, Auré, Nexus, Sentinel, Verifier e Vault.
- Uma consolidação final do Atlas.
- Relatórios individuais e consolidação salvos na Área de Trabalho e na trilha de auditoria.
- Envio do resumo diário por e-mail quando SMTP estiver configurado.
- Execução somente leitura: o monitor não altera código, banco de produção, pagamentos nem deployments.

## Variáveis de ambiente na Vercel

Configure em **Project Settings → Environment Variables**. Não coloque valores secretos no GitHub.

| Variável | Obrigatória | Finalidade |
| --- | --- | --- |
| `CRON_SECRET` | Sim | Protege a rota chamada pelo Vercel Cron. Use um valor aleatório forte. |
| `AI_GATEWAY_API_KEY` | Sim | Autoriza as análises dos oito agentes via Vercel AI Gateway. |
| `AI_GATEWAY_MODEL` | Não | Modelo opcional; padrão `alibaba/qwen3-coder-30b-a3b`. |
| `BYFABIA_GITHUB_TOKEN` | Recomendada | Token de leitura do repositório para Forge e análises de código. Conceda somente permissões mínimas de leitura. |
| `BYFABIA_VERCEL_TOKEN` | Recomendada | Token de leitura para Pulse consultar projeto e deployments. |
| `BYFABIA_VERCEL_PROJECT_ID` | Não | Identificador do projeto; há um valor padrão no código atual. |
| `BYFABIA_VERCEL_TEAM_ID` | Não | Identificador da equipe; há um valor padrão no código atual. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Para e-mail | Conta SMTP usada para enviar o feedback do Atlas. |
| `SMTP_FROM` | Não | Remetente; se omitido, usa `SMTP_USER`. |
| `ADMIN_EMAIL` | Sim para e-mail | Um ou mais destinatários separados por vírgula. |

A conexão GitHub usada pelo ChatGPT não configura automaticamente `BYFABIA_GITHUB_TOKEN` na Vercel. Gere/configure o token diretamente no provedor e armazene-o somente nas variáveis de ambiente da Vercel. Nunca envie o token pelo chat.

## Agendamento

O arquivo `vercel.json` registra:

- Rota: `/api/cron/agents`
- Frequência: diariamente às 12:00 UTC (09:00 em Brasília, UTC-3).

A Vercel envia a chamada agendada com `Authorization: Bearer <CRON_SECRET>`. A rota rejeita chamadas sem o segredo.

## Como confirmar

1. Faça o merge desta branch após revisar o Preview.
2. Configure as variáveis obrigatórias na Vercel para o ambiente Production.
3. Confirme que o painel mostra o monitoramento e o SMTP como configurados.
4. Após o primeiro agendamento, abra **Administração → Agentes → Área de trabalho** e procure os relatórios dos sete especialistas e a consolidação do Atlas.
5. Confira também o e-mail dos administradores.

## Limitações importantes desta primeira versão

- A análise é baseada em metadados de GitHub/Vercel e em uma amostra limitada de arquivos-fonte; não é uma varredura completa do repositório.
- Auré não recebe screenshots/renderização do site nesta rotina.
- Verifier não executa suíte de testes; aponta riscos e testes recomendados com base no material disponível.
- Vault não consulta coleções nem dados de clientes no MongoDB; não faz auditoria operacional do banco.
- Sentinel faz revisão estática limitada; não substitui SAST/DAST, pentest ou revisão humana.
- Os agentes podem recomendar atualizações, mas não alteram código, dados, pagamentos nem publicam deployments.
- Se uma integração estiver desconectada, o relatório deve declarar essa limitação. Não interprete falta de dados como confirmação de segurança.

A autonomia desta etapa é de monitoramento, análise, geração de relatórios e notificação. Mudanças em produção continuam exigindo aprovação explícita.
