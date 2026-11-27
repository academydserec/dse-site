# dse-site

Site institucional da DSE.

## Pré-requisitos

- Node.js 24 (versão indicada no `.nvmrc`)
- Docker com Compose (no Windows, Docker Desktop)
- Git

## Como rodar

```bash
npm ci               # instala as dependências
npm run setup:env    # cria o .env com senhas aleatórias
npm run db:up        # sobe o PostgreSQL
npm run db:migrate   # cria as tabelas
npm run dev          # http://localhost:3000
```

Para conferir a conexão com o banco: <http://localhost:3000/api/health>.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run lint` | Análise estática |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes |
| `npm run build` | Build de produção |
| `npm run db:generate` | Gera uma migração a partir do schema |
| `npm run db:down` | Para o banco (os dados permanecem) |

## Estrutura

```
src/
  app/
    (site)/       páginas públicas: início, Academy, Spotlight
    admin/        área restrita (ainda sem autenticação e sem dados)
    api/health/   verificação de saúde
  components/     componentes de interface
  db/             schema (Drizzle) e conexão
  lib/            código compartilhado
drizzle/          migrações SQL (versionadas)
docker/           inicialização do PostgreSQL
scripts/          utilitários
docs/             decisões do projeto
```

## Estilos

- Use classes do Tailwind direto nos componentes.
- Cores, fontes, raio e sombra da marca ficam no `@theme` de `src/app/globals.css`.
- Repetiu o mesmo conjunto de classes? Crie um componente (exemplo: `Cartao`).

## Fluxo de trabalho

- Crie uma branch por entrega e abra um pull request para a `main`.
- Alterou o `schema.ts`? Rode `npm run db:generate` e versione a migração.
- Nunca versione o `.env`.

## Problemas comuns

- **Porta 5432 ocupada:** pare o PostgreSQL instalado na máquina ou altere a porta no
  `docker-compose.yml` e nas duas URLs do `.env`.
- **Senha recusada depois de recriar o `.env`:** o banco guarda a senha do primeiro uso.
  Em desenvolvimento, `docker compose down -v` apaga o volume **e todos os dados**.
