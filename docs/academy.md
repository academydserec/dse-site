# Academy: vagas e trilhas da semana

Página `/academy` (ligada por `RECURSOS.academy`). Os dados vêm de uma **rotina semanal** no GitHub Actions;
o site nunca consulta a Gupy nem a IA durante a visita de uma pessoa.

## Como funciona

```
segunda, 08h (Recife) ─ .github/workflows/atualizar-semanal.yml
   └─ scripts/atualizar-semanal.mts
        1. busca vagas na Gupy (7 buscas, com pausa entre elas)
        2. valida (src/lib/vagas/tratar.ts) e calcula as ferramentas mais pedidas por área
        3. gera com IA (Groq) uma trilha por área, igual para todas as pessoas
        4. grava src/data/semanal.json
   └─ commit na main ("Atualização semanal...") e disparo do deploy
```

O site lê `src/data/semanal.json` (`src/lib/semanal/ler.ts`) e mostra as vagas (com filtro por nível) e as
trilhas (em abas). Não há banco nem chamada externa nas visitas.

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
