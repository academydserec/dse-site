# dse-site

[![CI](https://github.com/academydserec/dse-site/actions/workflows/ci.yml/badge.svg)](https://github.com/academydserec/dse-site/actions/workflows/ci.yml)
[![Segurança](https://github.com/academydserec/dse-site/actions/workflows/seguranca.yml/badge.svg)](https://github.com/academydserec/dse-site/actions/workflows/seguranca.yml)

Site da **DSE — Data Science Engineering Community**, comunidade de dados de Recife.

No ar: <https://dse-community-site.vercel.app>

- **Somos a DSE:** propósito, manifesto e founders.
- **Eventos:** o próximo evento (quando houver) e as edições passadas. O Call4Papers do PGDay está desligado por enquanto.
- **Parceiros:** comunidades e empresas parceiras, com um formulário para quem quer ser parceiro.

## Tecnologias

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · PostgreSQL 18 com Drizzle ORM ·
Zod · ALTCHA (anti-spam) · Nodemailer · Vitest. Banco em produção no Supabase; site na Vercel.

## Pré-requisitos

- Node.js 24 (versão indicada no `.nvmrc`)
- Docker com Compose (no Windows, Docker Desktop), para o banco de desenvolvimento
- Git

## Como rodar

```bash
npm ci               # instala as dependências
npm run setup:env    # cria o .env com senhas aleatórias (ou completa o que faltar)
npm run db:up        # sobe o PostgreSQL
npm run db:migrate   # cria as tabelas
npm run dev          # http://localhost:3000
```

Para conferir a conexão com o banco: <http://localhost:3000/api/health>.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run lint` | Análise estática |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes (os de banco usam PGlite, sem Docker) |
| `npm run build` | Build de produção |
| `npm run db:up` / `db:down` | Sobe / para o banco local (os dados permanecem) |
| `npm run db:generate` | Gera uma migração a partir do schema |
| `npm run db:migrate` | Aplica as migrações no banco local |
| `npm run db:migrate:producao` | Aplica as migrações **no banco de produção** (veja abaixo) |
| `npm run email:testar` | Envia um e-mail de teste com o SMTP do `.env` |

## Estrutura

```
src/
  app/
    (site)/                 páginas públicas
      page.tsx              início: Somos a DSE, Eventos e Parceiros
      eventos/call4papers/  formulário do Call4Papers
      parcerias/            formulário "Seja parceiro"
      spotlight/            Spotlight: proposta de tema ou palestra
      academy/              Academy: vagas (Gupy) e trilhas com IA (Groq)
    admin/                  área restrita, desligada (404)
    api/health/             verificação de saúde (testa o banco)
    api/altcha/             desafio anti-spam dos formulários
  components/               interface: cabeçalho, rodapé, formulários, ondas e nadadeiras
  db/                       schema (Drizzle), conexão e SSL
  lib/                      regras: validação, anti-spam, limites, e-mail, telefone, chamadas
drizzle/                    migrações SQL (versionadas)
docker/                     inicialização do PostgreSQL local
scripts/                    utilitários (criar .env, testar e-mail)
docs/                       decisões e guias de produção
public/                     marca (brand), fotos e logos dos parceiros
.github/workflows/          CI e deploy
```

## O que está no ar

`src/lib/recursos.ts` liga e desliga páginas: desligada = 404 e envio recusado. Hoje estão ligados
**Somos a DSE**, **Eventos**, **Call4Papers**, **Spotlight**, **Parcerias** e **Academy**.

Textos, founders, parceiros e links ficam em `src/lib/conteudo.ts`; fotos em `public/fotos/` e logos
dos parceiros em `public/parceiros/`.

### Call4Papers

- Os dados da chamada ficam em `src/lib/chamadas.ts` (hoje: PGDay Recife 2027, até 15/01/2027,
  23h59 de Recife). Sem `prazoFinal` o envio fica fechado; com ele, fecha sozinho depois do prazo.
- A pessoa informa nome, e-mail, telefone (opcional), LinkedIn e GitHub (opcionais), **título** e
  **resumo** (ou o link do documento completo) e confirma a idade e duas autorizações: guardar os
  dados e acessar o texto. Cada autorização é gravada com a versão do texto aceito.
- As submissões vão para `submissao_call4papers`. Os textos de autorização em
  `src/lib/call4papers/avisos.ts` são **provisórios** (dependem de validação jurídica).

### Spotlight

- `/spotlight`: qualquer pessoa propõe uma palestra ou sugere um tema para os eventos remotos, em fluxo contínuo (sem prazo).
- Campos: nome, e-mail, LinkedIn e cidade/UF (opcionais), nível, tipo (palestrar ou sugerir tema), área,
  formato e disponibilidade (só para quem vai palestrar), título e resumo; confirma a idade e autoriza o uso
  dos dados. Marcar "receber novidades por e-mail" é opcional e só então vira um registro de consentimento.
- As propostas vão para `proposta_palestra`; as autorizações, para `consentimento` (`origem = spotlight`),
  cada uma com a versão do texto aceito. Os textos em `src/lib/spotlight/opcoes.ts` são **provisórios**.
- Mesmas proteções do Call4Papers: validação no servidor, verificação ALTCHA e limite de 5 envios por hora
  por endereço. Hoje as propostas só são lidas pelo banco.

### Academy

- `/academy`: vagas em dados (do Portal Gupy, validadas, com link para a origem) e um roadmap de estudo por
  área e nível (júnior, pleno, sênior) e uma ideia de projeto por área, gerados por IA (Groq) e iguais para todas as
  pessoas.
- Os dados são atualizados **toda segunda-feira** por uma rotina no GitHub Actions
  (`.github/workflows/atualizar-semanal.yml`), que publica as vagas (`src/data/semanal.json`) e abre um PR para a equipe revisar os roadmaps
  (`src/data/roadmaps.json`). O site não consulta
  a Gupy nem a IA durante as visitas. Detalhes, proteções e como rodar à mão em [docs/academy.md](docs/academy.md).
- Segredo do GitHub Actions: `GROQ_API_KEY`. Sem ele, só as vagas se atualizam.
- Perfil com **login Google**: salvar vagas, informar nível e ferramentas, ver o **match** com cada vaga salva e seguir
  um roadmap marcando tópicos e etapas, com portfólio de repositórios (`/conta`). Variáveis: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `SITE_URL`; sem elas só o
  login fica indisponível. Detalhes e proteções em [docs/academy.md](docs/academy.md).

### Administração

- `/admin` (noindex, sem cache): resumo, lista com busca e filtro por status, detalhe, mudança de status e exportação em
  CSV das **propostas do Spotlight** e das **submissões do Call4Papers**.
- Acesso por **login Google** de quem estiver em `ADMIN_EMAILS` (e-mails separados por vírgula). Quem não estiver na
  lista vê "página não encontrada", e cada ação confere de novo no servidor. Sem a variável, ninguém acessa.
- O CSV neutraliza células que o Excel executaria como fórmula; os textos enviados pelas pessoas são exibidos como texto puro.

### Como os roadmaps são montados

- As trilhas **não são para uma vaga específica**: são por área e nível e saem do que **as vagas daquela área pedem**.
  A rotina semanal lê o título e a descrição de cada vaga da Gupy e conta quantas pedem cada ferramenta e cada competência
  (estatística, ETL, testes A/B, CI/CD, inglês...), em `src/lib/vagas/radiografia.ts`. Com menos de 8 vagas no nível, usa a
  área; com menos de 8 na área, usa todas, e a tela informa qual foi o caso.
- A IA recebe **só esses nomes e números** (nunca o texto das vagas, que é conteúdo de terceiros) e monta a trilha cobrindo o
  que mais aparece, com os fundamentos que isso pressupõe, citando a demanda no "por que" de cada etapa. A base calculada é
  gravada em cada roadmap e aparece na tela ("Montado a partir de N vagas...").
- Para testar sem gravar nada: `SEMANAL_AMOSTRA=ciencia_de_dados/pleno node --env-file=.env.local node_modules/tsx/dist/cli.mjs scripts/atualizar-semanal.mts`.

### Prazos dos roadmaps

- Os prazos são **estimados pelo conteúdo** de cada etapa (3 h por tópico e 2 h por passo da prática, com mínimo de 8 h), em
  `src/lib/trilhas/ritmo.ts`, e **sempre para o ritmo mínimo de 3 h por semana**. Quem tem mais tempo escolhe 6 h (2x) ou
  9 h (3x) no próprio roadmap, e o caminho encurta. Vale também para as trilhas que a pessoa já segue. O número de semanas
  que a IA gera é só um apoio para trilhas antigas, sem tópicos.

### Resumo semanal de vagas por e-mail

- No perfil (`/conta`), quem quiser liga o **resumo semanal**: toda segunda, às 10h de Recife, recebe até 5 vagas com
  o maior match com o seu perfil (mínimo de 40%). O aceite fica registrado (finalidade `resumo_semanal`).
- Todo e-mail traz um link de **cancelamento de um clique** (assinado, também aceito por POST) e o cabeçalho
  `List-Unsubscribe`. Cada pessoa recebe no máximo um por cinco dias e só se houver vaga com match suficiente.
- Quem envia é uma rotina agendada da Vercel (`vercel.json`, `/api/cron/resumo`), protegida por `CRON_SECRET`; usa o
  mesmo SMTP do formulário de parcerias, com no máximo 200 envios por execução.

### Eventos

- `/eventos` lista os próximos eventos e as edições passadas; cada evento tem página (`/eventos/<slug>`) e arquivo de
  calendário (`/eventos/<slug>/calendario.ics`) com link para o Google Agenda.
- **Para anunciar um evento**, acrescente um item em `src/lib/eventos.ts` (nome, data, local, links). Ele aparece sozinho
  como "próximo evento" na página inicial e passa para "edições passadas" quando acaba. Sem evento futuro, a inicial
  não mostra nada e `/eventos` leva ao Spotlight.

### A DSE em números

- Seção na página inicial e página `/impacto` com totais agregados e anônimos: eventos, vagas da semana, roadmaps, pessoas com
  perfil, trilhas seguidas, etapas concluídas, projetos registrados, vagas salvas e propostas de palestra.
- Só contagens (`src/lib/impacto/impacto.ts`); contagens de 1 a 4 aparecem como "menos de 5" para não apontar ninguém.
  Atualizado de hora em hora; se o banco estiver fora do ar, a seção mostra só o que não depende dele.

### Compartilhar nas redes

- Prévia (imagem, título e descrição) quando o site é colado no LinkedIn, WhatsApp, X e outros: `src/app/opengraph-image.tsx`
  e as etiquetas do `layout.tsx`. Usa `SITE_URL` como endereço público.
- Botões de compartilhar (LinkedIn, WhatsApp, X e copiar link, sem rastreadores) nos roadmaps (o link abre a mesma área e
  nível) e nas páginas de evento.
- `/sitemap.xml` e `/robots.txt`: o mapa lista só as páginas públicas; perfil, administração e rotinas ficam fora.

### Parcerias

- `/parcerias` recebe pedidos de parceria e envia um e-mail aos endereços de `CONTATO_PARCERIA`
  em `src/lib/conteudo.ts`. **Nada é gravado no banco**: o pedido só existe no e-mail.
- Precisa das variáveis `SMTP_*` (veja o `.env.example`); sem elas, o envio responde erro.

### Anti-spam e limites

- Verificação **ALTCHA** em todos os formulários: cada desafio vale uma única vez.
- Menos erros de digitação nos formulários: o e-mail fica em minúsculas, sem espaços, com sugestão de
  correção (`gmial.com`, `.con`, `.combr`) e, no envio, o servidor confere se o domínio existe e recebe
  e-mail (consulta DNS, `src/lib/dominio-de-email.ts`; se o DNS falhar, deixa passar). Endereços de LinkedIn,
  GitHub, site e link do documento são completados sozinhos (`https://`, ou `@usuario` no GitHub).
- Limite de envios por endereço, guardado no banco (`limite_acesso`, `desafio_altcha_usado`), então
  vale para todas as instâncias e sobrevive a reinícios: Call4Papers e Spotlight 5 por hora, Parcerias 3 por hora.
- O IP vem de `x-vercel-forwarded-for` na Vercel; em servidor próprio, do último valor de
  `X-Forwarded-For` (a aplicação só pode ficar acessível pelo proxy).

### Limites e ajudas dos formulários

Os limites ficam em `LIMITES` (`src/lib/call4papers/avisos.ts` e `src/lib/parceria/validacao.ts`) e
valem no navegador (`maxLength` e contador) e no servidor, que é quem decide.

| Campo | Call4Papers | Spotlight | Parcerias |
|---|---|---|---|
| Nome | 2 a 80 caracteres | 2 a 80 | 2 a 120 (organização e contato) |
| E-mail | até 254, precisa de `@` e formato válido | igual | igual |
| Telefone (opcional) | 10 a 15 dígitos, com DDD | não tem | até 30 caracteres |
| LinkedIn / GitHub (opcionais) | https do próprio site, até 200 | só LinkedIn | site: https, até 200 |
| Cidade e UF (opcional) | não tem | letras, UF existente, até 80 | não tem |
| Título | 1 a 160 | 1 a 160 | não tem |
| Resumo | até 2.000, ou link | até 2.000 | mensagem até 2.000 |
| Link do documento | https, sem usuário e senha, até 500 | não tem | não tem |

- **E-mail:** fica em minúsculas e sem espaços enquanto se digita; avisa na hora quando está errado
  (ao sair do campo e ao tentar enviar); sugere o domínio certo quando parece erro de digitação
  (`gmial.com` → `gmail.com`).
- **Telefone:** máscara `(81) 91234-5678`, ou `+55 (81) 91234-5678` com o código do país.
- As regras ficam em `src/lib/email.ts` e `src/lib/telefone.ts`, com testes.

## Variáveis de ambiente

Veja o `.env.example`. `npm run setup:env` cria o `.env` de desenvolvimento.

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Conexão da aplicação com o banco |
| `DATABASE_ADMIN_URL` | Só para as migrações (não vai para a Vercel) |
| `DATABASE_SSL` | `require` (ou `verify` com `DATABASE_SSL_CA_FILE`) em banco hospedado |
| `DATABASE_POOL_MAX` | Conexões por instância (use 3 na Vercel) |
| `ALTCHA_HMAC_SECRET` | Assina o desafio anti-spam (32+ caracteres) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | E-mail dos pedidos de parceria (Gmail: senha de app) |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | Chave fixa entre deploys (produção) |

## Produção

- **Site:** Vercel, na região `iad1` (`vercel.json`), perto do banco.
- **Banco:** Supabase (PostgreSQL), pelo pooler em modo transação (porta 6543) com SSL.
- **Deploy:** a cada merge na `main`, o fluxo `.github/workflows/deploy.yml` publica na Vercel com o
  segredo `VERCEL_TOKEN`. A Vercel não está ligada ao repositório pela integração Git, porque a conta
  da Vercel e a do repositório são diferentes.
- **Migrações de produção:** ficam em `.env.producao` (ignorado pelo Git, com `DATABASE_URL`,
  `DATABASE_ADMIN_URL` e `DATABASE_SSL`), e `npm run db:migrate:producao` as aplica. Rode **antes** de
  mesclar um PR que mude o schema, e só de propósito. Nunca coloque esses valores no `.env` de
  desenvolvimento.
- **Supabase:** mantenha RLS ativo nas tabelas (elas guardam dados pessoais), inclusive nas novas.

Detalhes em [`docs/deploy-vercel.md`](docs/deploy-vercel.md) e
[`docs/producao-call4papers.md`](docs/producao-call4papers.md); decisões em
[`docs/arquitetura.md`](docs/arquitetura.md).

## Pipeline (CI/CD)

```
pull request ─► CI ─────────────────────► lint · tipos · testes com cobertura (piso 85%) · migrações em dia · migração
              │                              em banco descartável · build · testes de ponta a ponta (navegador de verdade) · Lighthouse
              ├► Prévia ──────────────────► endereço de teste do PR, comentado nele (sem banco de produção)
              └► Segurança ───────────────► gitleaks (segredos no histórico) · CodeQL · npm audit · revisão de dependências
push na main ─► CI ─(verde)─► Deploy ─────► publica na Vercel ─► confere o site (12 verificações) ─► volta para a
                                             versão anterior se a conferência falhar
segunda ─────► Atualização semanal ───────► vagas direto na main · roadmaps em PR para revisão
segunda ─────► Dependabot ────────────────► PRs de atualização (dependências e ações), agrupados
```

- **O deploy só sai depois da CI verde** e publica exatamente o commit que ela aprovou (`.github/workflows/deploy.yml`).
- **Conferência depois do deploy:** `scripts/verificar-site.mjs` testa páginas, conteúdo e cabeçalhos de segurança; se
  falhar, o deploy faz `vercel rollback`. Dá para rodar à mão: `node scripts/verificar-site.mjs <endereço>`.
- **Testes de ponta a ponta** (`e2e/`, Playwright + axe): login com um "Google de mentira" local, a jornada completa da
  conta (perfil, vaga, match, trilha, portfólio, resumo, exclusão), a administração, as páginas públicas e a
  acessibilidade (WCAG A e AA, falha em problema sério ou crítico). Rodam no job `e2e` da CI, com banco descartável;
  se falharem, o relatório com capturas e rastros fica como artefato. Local: `DATABASE_URL=... npm run e2e`
  (use `PLAYWRIGHT_CHANNEL=msedge` para usar o Edge instalado).
- **Qualidade (Lighthouse):** `lighthouserc.json` mede desempenho, acessibilidade, boas práticas e SEO da inicial, da Academy e
  de Eventos (hoje 100 em tudo) e falha a CI se desempenho cair abaixo de 80 ou acessibilidade/SEO abaixo de 90.
  Local: `npm run build && npm run lighthouse`.
- **Prévia por PR:** `.github/workflows/previa.yml` publica uma versão de teste e comenta o endereço no PR. Roda **sem o
  banco de produção** (as variáveis na Vercel valem só para Production), então login e formulários não funcionam nela.
- **Migração de produção com aprovação:** `.github/workflows/migrar-producao.yml` (Actions > Run workflow, digitando
  "migrar") aplica as migrações pendentes depois da aprovação de um revisor e confere se não sobrou migração pendente
  nem tabela sem RLS (`scripts/estado-do-banco.mjs`). Exige o ambiente `producao` configurado (veja abaixo).
- **Cobertura:** `npm run test:cobertura` (a CI mostra o resumo na execução e falha se cair abaixo do piso).
- **Segurança:** `.github/workflows/seguranca.yml`. Ligue também, em *Settings > Code security*, o **Dependency graph** (a revisão de dependências em PRs só funciona
  com ele; depois crie a variável `DEPENDENCY_GRAPH=true` em *Actions > Variables*), a **varredura de
  segredos** e a **proteção contra envio de segredos** (push protection), os **alertas do Dependabot** e, se quiser, a
  **proteção da `main`** (exigir CI verde). Atenção: a proteção da `main` bloquearia o envio direto que a rotina
  semanal faz das vagas; ela teria de ser adaptada.
- **Configuração que só você pode fazer (Settings do repositório):** (1) *Environments* > novo ambiente `producao`, com
  você como revisora obrigatória e o segredo `DATABASE_ADMIN_URL` (endereço de administrador do banco de produção, porta
  5432); (2) a **proteção da `main`**, se quiser exigir CI verde; (3) o *Dependency graph* e a variável
  `DEPENDENCY_GRAPH=true`, para a revisão de dependências em PRs.
- `.github/CODEOWNERS` define quem revisa cada parte; `.github/dependabot.yml`, as atualizações automáticas.

## Fluxo de trabalho

- Crie uma branch por entrega e abra um pull request para a `main`.
- A **CI** (`.github/workflows/ci.yml`) roda em cada pull request: lint, tipos, testes, conferência de
  que as migrações acompanham o schema, migração em banco descartável e build.
- Alterou o `schema.ts`? Rode `npm run db:generate` e versione a migração; em produção, aplique-a
  antes do merge.
- Este projeto usa uma versão do Next.js com mudanças em relação ao que você conhece: leia o guia
  correspondente em `node_modules/next/dist/docs/` antes de mexer em convenções (veja o `AGENTS.md`).
- Nunca versione `.env`, `.env.producao` ou qualquer senha.

## Estilos

- Use classes do Tailwind direto nos componentes.
- Cores, fontes, raio e sombra da marca ficam no `@theme` de `src/app/globals.css`.
- Repetiu o mesmo conjunto de classes? Crie um componente (exemplo: `Cartao`).
- Animações respeitam "reduzir movimento"; as ondas e nadadeiras vêm de `src/lib/onda.ts`.

## Pendências conhecidas

- Textos de autorização, regra para menores de 18 anos e política de privacidade: validação jurídica.
- Autorização de uso das fotos, das logos dos parceiros e do logo do PostgreSQL (marca registrada).
- Administração e leitura das submissões ainda não existem (hoje, consulta pelo banco).

## Problemas comuns

- **Porta 5432 ocupada:** pare o PostgreSQL instalado na máquina ou altere a porta no
  `docker-compose.yml` e nas duas URLs do `.env`.
- **Senha recusada depois de recriar o `.env`:** o banco guarda a senha do primeiro uso.
  Em desenvolvimento, `docker compose down -v` apaga o volume **e todos os dados**.
- **Envio de e-mail falha:** rode `npm run email:testar`. `EAUTH` costuma ser senha comum no lugar da
  senha de app do Gmail.
- **`git push` trava no Windows:** o gerenciador de credenciais pode estar esperando uma janela de
  login; use `git -c credential.helper="!gh auth git-credential" push`.
