# Deploy na Vercel

O site roda na Vercel e o banco no Supabase. Passo a passo e decisões.

## 1. Banco (antes do primeiro deploy)

- Aplicar as migrações com `npm run db:migrate:producao` (conexão direta, porta 5432).
- Ativar RLS nas tabelas novas (`limite_acesso` e `desafio_altcha_usado`), como nas demais:
  `ALTER TABLE limite_acesso ENABLE ROW LEVEL SECURITY;` e o mesmo para `desafio_altcha_usado`.
- O site e o limite de requisições dependem dessas tabelas: sem a migração, o envio falha.

## 2. Projeto na Vercel

1. Importar o repositório do GitHub. Framework: Next.js (detectado sozinho).
2. Variáveis de ambiente (Production):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | URL do pooler em **modo transação** (host do Supabase, porta `6543`) |
| `DATABASE_SSL` | `require` (ou `verify` com certificado) |
| `DATABASE_POOL_MAX` | `3` |
| `ALTCHA_HMAC_SECRET` | segredo novo, com 32+ caracteres |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | `openssl rand -base64 32`, fixo entre deploys |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP da conta que envia o e-mail de parceria (Gmail: `smtp.gmail.com`, `465`, e uma **senha de app**) |
| `EMAIL_FROM` (opcional) | remetente exibido; por padrão, o `SMTP_USER` |

   `DATABASE_ADMIN_URL` **não** vai para a Vercel: serve só para migrações, feitas fora.
3. Região das funções: `vercel.json` fixa `iad1` (Washington), perto do banco em `us-east-1`.
   Se o banco for movido para São Paulo, troque para `gru1`.
4. Domínio: adicionar na aba Domains e apontar o DNS como a Vercel indicar.

## 3. Depois do deploy

- Abrir `/api/health` (deve responder `ok`) e fazer um envio de teste em `/eventos/call4papers`.
- Conferir no banco que a submissão entrou e tem as duas autorizações.
- Plano Hobby da Vercel é para uso não comercial; confira os termos ou use o plano Pro.

## O que mudou no código para a Vercel

- Limite de envios e controle de desafios usados agora ficam no banco (antes, em memória).
- Leitura do IP pelo cabeçalho da Vercel (`x-vercel-forwarded-for`), só quando `VERCEL` está definida.
- Pool de conexões configurável (`DATABASE_POOL_MAX`) e conexões ociosas devolvidas em 10 s.
