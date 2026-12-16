# Academy: vagas e trilhas da semana

Página `/academy` (ligada por `RECURSOS.academy`). Os dados vêm de uma **rotina semanal** no GitHub Actions;
o site nunca consulta a Gupy nem a IA durante a visita de uma pessoa.

## Como funciona

```
segunda, 08h (Recife) ─ .github/workflows/atualizar-semanal.yml
   └─ scripts/atualizar-semanal.mts
        1. busca vagas na Gupy (7 buscas, com pausa entre elas)
        2. valida (src/lib/vagas/tratar.ts) e calcula as ferramentas mais pedidas por área
        3. gera com IA (Groq) um roadmap por área e nível (júnior, pleno, sênior) e uma ideia de projeto por área
        4. grava src/data/semanal.json
   └─ commit na main ("Atualização semanal...") e disparo do deploy
```

O site lê `src/data/semanal.json` (`src/lib/semanal/ler.ts`) e mostra as vagas (com filtro por nível), os
roadmaps (por área e nível, com conselho de mentor em cada etapa) e a ideia de projeto da área. Iguais para
todas as pessoas; não há banco nem chamada externa nas visitas. São 16 chamadas à IA por semana, com pausa
entre elas por causa do limite por minuto (a rotina leva alguns minutos).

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
- **Seguir um roadmap:** a pessoa segue um dos roadmaps gerais da semana (cópia guardada em `trilha_salva`, então
  não muda quando a semana vira) e marca as etapas concluídas. A vaga salva indica o roadmap mais próximo. O match do
  roadmap compara as ferramentas que as vagas do nível pedem com as do perfil. Máximo de 20 trilhas e 50 vagas.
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
