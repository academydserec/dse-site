# Arquitetura da V1

## Decisões

| Tema | Decisão |
|---|---|
| Código | Projeto novo, em um único repositório |
| Aplicação | Next.js (App Router) com TypeScript |
| Banco | PostgreSQL 18 com Drizzle ORM (versão fixada) |
| Estilo | Tailwind CSS v4, com as cores da marca no `@theme` de `globals.css` |
| Fontes | Inter e Saira servidas pela própria aplicação |
| Hospedagem | VPS com Docker Compose e Caddy |

## Entregas

| Ordem | Entrega | Situação |
|---|---|---|
| 1 | Fundação do projeto | Feita |
| 2 | Spotlight: formulário, validação, anti-spam (ALTCHA e limite de requisições) e gravação | Próxima |
| 3 | Autenticação (Better Auth) e leitura das propostas na administração | Pendente |
| 4 | Início, Academy, eventos e parceiros | Pendente |
| 5 | Deploy: imagem da aplicação, Caddy, backup cifrado, monitoramento e teste de carga | Pendente |

Marketing (CRM) fica depois da V1.

## Pontos em aberto

- Base legal e texto do aviso de privacidade do Spotlight (validação jurídica).
- Tratamento de propostas de menores de 18 anos (validação jurídica).
- Autorização de uso de logos e fotos.
- Licença do repositório.
