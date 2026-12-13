# Produção: o que falta para publicar só o Call4Papers

> Hospedagem mais simples: **Vercel** (veja `docs/deploy-vercel.md`). Este documento descreve também
> a alternativa com VPS própria.

Escopo: `/` (Somos a DSE e Eventos) e `/eventos/call4papers` no ar, com as submissões gravadas e
consultáveis. Spotlight, Academy e administração ficam desligados (`src/lib/recursos.ts`). Nada disso existe ainda no repositório; hoje só há o ambiente de
desenvolvimento (`docker-compose.yml`).

## Bloqueantes

| Item | Situação | O que fazer |
|---|---|---|
| Dados da chamada | `prazoFinal` vazio em `src/lib/chamadas.ts`; a página mostra "abrem em breve" | Informar prazo e data de divulgação |
| Aviso de privacidade | Texto provisório (`spotlight-rascunho-1`) | Validação jurídica; trocar texto e versão |
| Menores de 18 anos | Envio bloqueado | Decisão jurídica |
| Ler as submissões | Não há administração (entrega 3) | Opção A: consulta/exportação via `psql` por quem tem acesso ao servidor. Opção B: entregar autenticação e listagem antes |
| Páginas inacabadas | Já respondem 404 (`recursos.ts`) | Por segurança, bloquear também `/admin` no Caddy |
| Fotos e links | Fotos de fundadores e de eventos já estão no site (vieram do protótipo) | Confirmar a autorização de uso de imagem (ponto em aberto da V1) |
| Política de privacidade | Não há página; o rodapé não a cita | Publicar com o texto validado juridicamente |
| Domínio e DNS | Não definido | Registro A/AAAA para a VPS |

## Arquitetura de produção

- **Banco:** PostgreSQL no Supabase (pooler, porta 5432, SSL). Migrações já aplicadas em
  produção (6 tabelas, 3 migrações).
- **Site:** Next.js em uma VPS, com Docker e Caddy. A VPS **não** hospeda banco.

## Infraestrutura a criar (VPS)

1. **VPS** (1 vCPU e 2 GB bastam) com Docker, firewall liberando só 22, 80 e 443, acesso SSH por
   chave e atualizações automáticas de segurança. Ela precisa de saída para o host do banco
   (porta 5432).
2. **Imagem da aplicação**: `Dockerfile` em etapas (Node 24), com `output: "standalone"` no
   `next.config.ts`, usuário sem privilégios e `HEALTHCHECK` em `/api/health`.
3. **Compose de produção**, separado do de desenvolvimento: só `app` (sem porta publicada) e
   `caddy` (80/443), com volume para os certificados.
4. **Caddy**: HTTPS automático, `Strict-Transport-Security`, bloqueio de `/admin`, limite de
   tamanho de corpo e repasse do IP real. A aplicação usa o **último** valor de
   `X-Forwarded-For` e **só pode ser acessível pelo Caddy**, senão o limite por IP é burlável.
5. **Segredos** no servidor (nunca no Git): `DATABASE_URL` (Supabase), `DATABASE_SSL`
   (`require`, ou `verify` com `DATABASE_SSL_CA_FILE`), `ALTCHA_HMAC_SECRET` (valor novo em
   produção) e `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (chave fixa entre deploys).
   A aplicação não precisa de `DATABASE_ADMIN_URL`: ele serve só para as migrações.
6. **Migrações**: `npm run db:migrate:producao`, a partir de um computador ou da CI, antes de
   cada deploy que mude o schema (nunca de dentro da VPS pública sem necessidade).
7. **Deploy**: GitHub Actions (CI já existe) construindo a imagem, publicando no registro e
   atualizando a VPS por SSH; plano de volta à versão anterior.
8. **Monitoramento**: verificação externa de `/api/health` (que testa o banco) e do certificado,
   com alerta; rotação de logs do Docker; alerta de disco.
9. **Teste de carga** no formulário antes da abertura (o desafio do ALTCHA e o envio).

## Banco no Supabase: pontos de atenção

- **Troque a senha**: ela foi compartilhada em conversa e em captura de tela.
- **RLS**: as tabelas ficam no schema `public`, exposto pela API de dados do Supabase. Ative RLS
  em todas (sem políticas; o dono das tabelas, usado pela aplicação, não é afetado) ou desative a
  API de dados do projeto. **Ainda pendente.**
- **Usuário único**: a aplicação usa o mesmo usuário que migra o schema. O ideal é um segundo
  usuário só com SELECT/INSERT/UPDATE/DELETE para a aplicação, e outro só de leitura para consultas.
- **Backup**: confira o que o plano do Supabase inclui (backups diários, retenção, restauração
  pontual) e, se for pouco, faça `pg_dump` cifrado para fora, com teste de restauração.
- **Latência**: o pooler usado fica em `us-east-1`. Para um site no Brasil, um projeto na região
  de São Paulo responde bem mais rápido; vale considerar antes do lançamento.
- **Certificado**: `DATABASE_SSL=require` criptografa, mas não confere o servidor. Para conferir,
  baixe o certificado em Project Settings → Database e use `verify`.
- **Pooler**: a porta 5432 do pooler é o modo de sessão; o pool da aplicação usa até 10 conexões.

## Limitações atuais a conhecer

- Não há **e-mail de confirmação** nem aviso à equipe quando chega uma proposta.
- Não há **CSP** (política de conteúdo); vale adicionar no Caddy ou no `next.config.ts`.
- Não há rotina para **atender pedidos de exclusão ou revogação** de dados.
- Corrigir antes: `npm audit` aponta dependências de desenvolvimento vulneráveis (`cross-spawn`,
  `esbuild`, `minimatch`).
