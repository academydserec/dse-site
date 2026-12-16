# Academy: vagas e trilhas da semana

Página `/academy` (ligada por `RECURSOS.academy`). Os dados vêm de uma **rotina semanal** no GitHub Actions;
o site nunca consulta a Gupy nem a IA durante a visita de uma pessoa.

## Como funciona

```
segunda, 08h (Recife) ─ .github/workflows/atualizar-semanal.yml
   └─ scripts/atualizar-semanal.mts
        1. busca vagas na Gupy (7 buscas, com pausa entre elas) e valida
        2. calcula as ferramentas mais pedidas por área e nível e em quantas vagas cada uma aparece
        3. gera com IA (Groq) um roadmap por área e nível e uma ideia de projeto por área
   ├─ src/data/semanal.json  (vagas)    → commit direto na main e deploy
   └─ src/data/roadmaps.json (roadmaps) → PR "Revisar os roadmaps da semana", que só publica quando a equipe mescla
```

O site lê os dois arquivos (`src/lib/semanal/ler.ts`); não há chamada à Gupy nem à IA durante as visitas. A
rotina leva uns 20 minutos, por causa do limite por minuto da IA.

### Revisar os roadmaps
Abra o PR **Revisar os roadmaps da semana**, leia (ou edite) `src/data/roadmaps.json` e mescle. Sem mesclar, o
site continua com a versão atual. Para o Actions conseguir abrir o PR sozinho, habilite em *Settings > Actions >
General* a opção **Allow GitHub Actions to create and approve pull requests**; sem ela, a rotina envia a branch
`revisao/roadmaps` e mostra o link para abrir o PR à mão. Um PR aberto pelo próprio Actions não dispara a CI: o
formato dos arquivos é conferido na própria rotina, antes de enviar.

### Proteções
- **Vagas:** só entram vagas com o formato esperado, da área de dados (fora proteção de dados, digitação, data
  center...), com prazo aberto, com **link https da Gupy** e sem repetição. Se menos de 5 vagas passarem,
  a rotina falha e **nada é alterado** (continua valendo a lista anterior).
- **Trilhas:** a resposta da IA só é aceita se passar no esquema (`src/lib/trilhas/trilha.ts`): textos simples,
  tamanhos limitados, etapas completas, sem links (as buscas no GitHub são montadas pelo site). Se uma trilha
  falhar, a da semana anterior é mantida. Sem `GROQ_API_KEY`, só as vagas se atualizam.
- **Formato do arquivo:** um teste (`src/lib/semanal/semanal.test.ts`) confere que `semanal.json` sempre tem o
  formato que o site espera.

### Rodar à mão
- No GitHub: Actions > "Atualização semanal (vagas e trilhas)" > Run workflow.
- Local: `node --env-file=.env.local node_modules/tsx/dist/cli.mjs scripts/atualizar-semanal.mts`
  (precisa de `GROQ_API_KEY` no `.env.local` para atualizar as trilhas).

## Atenção
- A Gupy **não oferece API oficial**: usamos o endereço que o próprio portal usa
  (`portal.gupy.io/api/job-search/jobs`), sem contrato de uso. Pode mudar ou ser bloqueado; nesse caso a
  rotina falha e o site segue com a última lista.
- A candidatura acontece sempre na Gupy ("Ver na origem"); "Denunciar" abre um e-mail para a equipe.

## Configuração

| Onde | O quê |
|---|---|
| GitHub: Settings > Secrets and variables > Actions | segredo `GROQ_API_KEY` (chave da Groq, console.groq.com) |
| `.env.local` (só para rodar à mão) | `GROQ_API_KEY` e, opcional, `GROQ_MODEL` (padrão `openai/gpt-oss-120b`) |

A chave **nunca** vai para o Git. A rotina usa o token do próprio Actions (`GITHUB_TOKEN`) para gravar na `main`
e disparar o deploy.

## Perfil (login com Google)

Para **salvar vagas**, ver o **match** com o seu perfil e **seguir um roadmap marcando o progresso**, a pessoa entra com a conta
Google. O login só pede nome e e-mail (escopos `openid email profile`), nunca a senha.

- **Fluxo** (`src/lib/conta/google.ts`, `src/app/api/conta/google/*`): OpenID Connect com código + PKCE, `state` e
  `nonce` num cookie httpOnly de 10 minutos; o código é trocado no servidor; o token é conferido (emissor,
  destinatário, validade, nonce e e-mail verificado). Só se volta para `/academy` e `/conta`.
- **Autorização (LGPD):** quem ainda não tem perfil só cria um se marcar a autorização, que fica registrada em
  `consentimento` (finalidade `perfil_academy`, com a versão do texto). Quem já tem perfil entra sem marcar de novo.
  O texto está em `src/lib/conta/usuarios.ts` e é **provisório**, aguardando revisão jurídica.
- **Sessão:** cookie `__Host-dse_sessao` (httpOnly, Secure, SameSite=Lax) de 30 dias; no banco fica só o
  resumo (SHA-256) do token.
- **Match** (`src/lib/conta/match.ts`): 70% pelas ferramentas da vaga que a pessoa tem e 30% pelo nível (sobrar nível
  pesa menos do que faltar). Mostra o que a pessoa tem e o que falta aprender.
- **Seguir um roadmap:** a pessoa segue um dos roadmaps da semana (cópia guardada em `trilha_salva`), marca
  **tópicos** e **etapas**, registra o **link do repositório** de cada projeto (só GitHub e GitLab; aparecem em "Meu
  portfólio", visível só para ela) e, ao concluir uma etapa, pode **acrescentar as ferramentas ao perfil**. Quando
  há versão nova, **Atualizar minha trilha** leva o progresso para as etapas equivalentes
  (`src/lib/conta/progresso.ts`). Cada ferramenta mostra quantas vagas abertas a pedem. Máximo de 20 trilhas e 50 vagas.
- **Custo de IA:** nenhuma visita ou ação de usuário chama a IA; só a rotina semanal (16 chamadas).
- **Exclusão:** "Excluir meu perfil e meus dados" apaga perfil, sessões, vagas e trilhas; o registro do aceite
  permanece, marcado como revogado.
- **Banco:** tabelas `usuario`, `sessao_usuario`, `vaga_salva` e `trilha_salva` (todas com RLS).

### Configuração do login

| Variável | Para quê |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | credenciais OAuth criadas no Google Cloud Console |
| `SITE_URL` | endereço público do site (https em produção); define o endereço de retorno |

URIs de redirecionamento autorizados no Google: `http://localhost:3000/api/conta/google/retorno` e
`https://SEU-SITE/api/conta/google/retorno`.
