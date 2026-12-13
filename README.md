# BYFABIA — E-commerce de Alta-Costura em Crochê

Projeto completo e modular pronto para deploy na **Vercel** e conexão com **MongoDB Atlas**.

## Estrutura do Projeto
- `src/app/login/page.tsx`: Tela de acesso minimalista (Google, Apple, E-mail com 2FA e aceite LGPD).
- `src/app/page.tsx`: Vitrine editorial estilo Prada, sacola lateral com barra de **Frete Grátis** e guia de preservação.
- `src/app/perfil/page.tsx`: Área privativa do cliente (Passaporte Digital, Linha do Tempo da confecção, Gostos salvos e NF-e).
- `src/app/admin/page.tsx`: Painel Administrativo dinâmico para gestão de peças, pedidos e frete grátis.
- `src/app/legal/page.tsx`: Termos legais (CDC 7 dias úteis, exclusões de mau uso/lavagem/manchas e LGPD).
- `src/app/api/auth/2fa/route.ts`: Autenticação segura com envio de código por e-mail e cookies `HttpOnly`.
- `src/app/api/webhooks/mercadolivre/route.ts`: Integração de pagamentos/pedidos Mercado Livre.
- `src/app/api/webhooks/nfe/route.ts`: Emissão de Nota Fiscal Eletrônica autenticada junto à SEFAZ / Gov.br.

## Como Subir na Vercel + MongoDB
1. Crie um cluster gratuito no **MongoDB Atlas** e copie a string de conexão (`MONGODB_URI`).
2. Suba esta pasta para um repositório privado no **GitHub**.
3. Acesse a **Vercel**, importe o repositório e configure as variáveis de ambiente listadas em `.env.example` (incluindo `ADMIN_EMAIL=pd.hsantos24@gmail.com`).
4. Clique em **Deploy**.
