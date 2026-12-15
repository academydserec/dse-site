# Administração do site

Área restrita em `/admin` para a equipe da DSE ler e acompanhar as submissões do Call4Papers.

## O que ela faz

- **Painel:** total de submissões e quantas há em cada status (enviada, em análise, aprovada, recusada).
- **Submissões:** lista com busca (nome, e-mail ou título), filtro por status e paginação (25 por página).
- **Detalhe:** todos os dados, o resumo ou o link do documento, as duas autorizações (com a versão do
  texto e a data), mudança de status (fica registrado quem mudou e quando).
- **Baixar CSV:** todas as submissões, com acentos corretos no Excel e proteção contra fórmulas.
- Os pedidos de **parceria** não aparecem aqui: chegam só por e-mail.

## Como funciona o acesso

- **Sem cadastro público.** Os administradores são criados por um script, no terminal.
- Login com e-mail e senha (guardada com `scrypt`, nunca em texto). A sessão dura 8 horas, vive no banco e o
  navegador guarda só um token aleatório num cookie `httpOnly` (em produção, `__Host-dse_admin`, só por HTTPS).
- **Cada página e cada ação confere o login por conta própria.** Esconder um botão não protege nada.
- Limite de tentativas: 5 por e-mail e 20 por endereço a cada 15 minutos. A resposta de erro é a mesma para
  e-mail desconhecido, senha errada e pessoa desativada.
- As páginas da administração saem com `Cache-Control: no-store` e `noindex`.

## Criar ou trocar a senha de um administrador

```bash
npm run admin:criar -- pessoa@exemplo.com "Nome da Pessoa"            # banco de desenvolvimento
npm run admin:criar:producao -- pessoa@exemplo.com "Nome da Pessoa"   # banco de produção
```

O script mostra em qual banco vai gravar e pede confirmação. A senha (12 a 128 caracteres) é digitada no
terminal, sem aparecer na tela. Se a pessoa já existe, a senha é redefinida e **todas as sessões dela são
encerradas**. Para desativar alguém: `update admin_usuario set ativo = false where email = '...'` (as sessões
dela deixam de valer na hora).

## RLS (segurança por linha)

Todas as tabelas têm RLS ligado, **sem políticas**: quem não é o dono das tabelas (nem tem `BYPASSRLS`) não lê
nem grava nada. É isso que protege os dados quando o banco é exposto por uma API pública, como a do Supabase.

- A aplicação conecta como dono das tabelas (produção) ou como `dse_app`, que tem `BYPASSRLS` (desenvolvimento).
- No Supabase, a migração também tira as permissões dos papéis `anon` e `authenticated`.
- **Tabela nova?** Use `.enableRLS()` no schema (`src/db/schema.ts`). Um teste (`src/lib/admin/admin.test.ts`)
  reprova a CI se alguma tabela do schema `public` ficar sem RLS.
- Banco de desenvolvimento antigo (criado antes desta migração): a migração dá `BYPASSRLS` ao `dse_app`
  sozinha, desde que seja rodada pelo administrador do banco (`npm run db:migrate`).

## Colocar no ar (primeira vez)

1. Aplicar as migrações em produção, **antes** de mesclar: `npm run db:migrate:producao`.
2. Criar o primeiro administrador: `npm run admin:criar:producao -- pessoa@exemplo.com "Nome"`.
3. Mesclar o pull request; o deploy publica. Entrar em `/admin`.

## Ideias para depois

- Verificação em duas etapas no login.
- Cadastro e desativação de administradores por tela.
- Guardar os pedidos de parceria no banco e listá-los aqui.
