# ByFabia — Luxury Crochet E-Commerce

Loja virtual completa desenvolvida em Next.js 14 (App Router), TypeScript, Tailwind CSS e MongoDB Atlas.

## Funcionalidades
- Vitrine de moda artesanal em crochê de luxo com filtros por categoria e busca instantânea
- Sacola lateral interativa com barra dinâmica de **Frete Grátis** (acima de R$ 399,00) e cálculo de frete por CEP
- Autenticação via código de verificação (2FA por e-mail) com sessão segura em cookie HTTP-only (JWT)
- Painel Administrativo exclusivo (`/admin`) protegido via Middleware para gestão de catálogo e pedidos
- Área do Cliente (`/perfil`) com histórico de pedidos, endereços e preferências de medidas
- Webhooks prontos para integração com Mercado Livre (`/api/webhooks/mercadolivre`) e Nota Fiscal Eletrônica (`/api/webhooks/nfe`)

## Variáveis de Ambiente
Configure no painel da Vercel (`Settings -> Environment Variables`):
- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `NEXT_PUBLIC_APP_URL`
