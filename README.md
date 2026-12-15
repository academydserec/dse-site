# dse-site

Site institucional da DSE.

## Pré-requisitos

- Node.js 24 (versão indicada no `.nvmrc`)
- Docker com Compose (no Windows, Docker Desktop)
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
    (site)/       páginas públicas: início (Somos a DSE e Eventos) e Call4Papers (Academy e Spotlight desligados)
    admin/        área restrita (ainda sem autenticação e sem dados)
    api/health/   verificação de saúde
    api/altcha/   desafio anti-spam do formulário
  components/     componentes de interface
  db/             schema (Drizzle) e conexão
  lib/            código compartilhado
drizzle/          migrações SQL (versionadas)
docker/           inicialização do PostgreSQL
scripts/          utilitários
docs/             decisões do projeto
```

## O que está no ar

O layout segue o protótipo do site: topo em degradê, seções da página inicial e rodapé.
Textos, fundadores e links ficam em `src/lib/conteudo.ts`; as fotos, em `public/fotos/`.

`src/lib/recursos.ts` liga e desliga páginas (desligada = 404 e envio recusado). Hoje só
**Somos a DSE**, **Eventos** e o **Call4Papers** estão ligados.

## Call4Papers

- Os dados da chamada ficam em `src/lib/chamadas.ts` (hoje: PGDay Recife 2027, até 15/01/2027).
  Sem `prazoFinal`, o envio fica fechado; com ele, fecha sozinho após o prazo.
- A pessoa envia o texto por extenso (até 20 mil caracteres) ou o link de um documento (https).
- Ficam registradas duas autorizações, com a versão do texto: guardar os dados e acessar o texto.
  Os textos em `src/lib/call4papers/avisos.ts` são **provisórios** (validação jurídica).
- As submissões vão para a tabela `submissao_call4papers`.

## Spotlight (desligado)

- Anti-spam com ALTCHA (cada desafio vale uma vez) e limite de 5 envios por hora por IP.
- Os dois controles ficam no banco (`limite_acesso`, `desafio_altcha_usado`), então valem para
  todas as instâncias e sobrevivem a reinícios.
- O IP vem de `x-vercel-forwarded-for` na Vercel; em servidor próprio, do último valor de
  `X-Forwarded-For`, e a aplicação só pode ser acessada pelo proxy.
- O aviso de privacidade em `src/lib/spotlight/opcoes.ts` é **provisório**. Não publique
  sem a validação jurídica.

## Limites dos formulários

Os limites ficam em `LIMITES` (`src/lib/call4papers/avisos.ts` e `src/lib/parceria/validacao.ts`) e valem
no navegador (`maxLength` e contador) e no servidor, que é quem decide.

| Campo | Call4Papers | Parcerias |
|---|---|---|
| Nome | 2 a 80 caracteres | 2 a 120 (organização e contato) |
| E-mail | até 254, precisa de `@` e formato válido | igual |
| Telefone (opcional) | 10 a 15 dígitos, com DDD | até 30 caracteres |
| LinkedIn / GitHub (opcionais) | https do próprio site, até 200 | site: https, até 200 |
| Título | 1 a 160 | não tem |
| Resumo | até 2.000, ou link | mensagem até 2.000 |
| Link do documento | https, sem usuário e senha, até 500 | não tem |

- **Máscaras e ajudas (Call4Papers e Parcerias):** o e-mail fica em minúsculas e sem espaços enquanto se
  digita, e uma sugestão aparece quando o domínio parece erro de digitação (`gmial.com` →
  `gmail.com`); o telefone é formatado como `(81) 91234-5678` (ou `+55 (81) 91234-5678`).
  As regras ficam em `src/lib/email.ts` e `src/lib/telefone.ts`, com testes.
- **E-mail errado:** o aviso aparece na hora (ao sair do campo e ao tentar enviar), nos dois formulários.
- Até 5 envios por hora por endereço no Call4Papers e 3 nas parcerias, com verificação anti-spam.

## Parcerias

- `/parcerias` recebe pedidos de parceria e envia um e-mail aos endereços de
  `CONTATO_PARCERIA` em `src/lib/conteudo.ts` (hoje: academydserec e recdseng, no Gmail).
- Usa o mesmo anti-spam do Call4Papers e limita a 3 pedidos por hora por IP. **Nada é gravado
  no banco**: o pedido só existe no e-mail.
- Precisa das variáveis `SMTP_*` (veja o `.env.example`). Sem elas, o envio responde erro.

## Banco de produção

- Fica em `.env.producao` (ignorado pelo Git), com `DATABASE_URL`, `DATABASE_ADMIN_URL` e
  `DATABASE_SSL` (veja o `.env.example`). Nunca coloque esses valores no `.env` de desenvolvimento.
- `npm run db:migrate:producao` aplica as migrações **no banco de produção**. Rode só de propósito.
- Em banco hospedado no Supabase, ative RLS nas tabelas (ou desative a API de dados do projeto):
  elas guardam dados pessoais.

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
