# Academy: vagas e trilhas com IA

Página `/academy` (ligada por `RECURSOS.academy`). Duas partes que mexem com serviços externos.

## Portal de vagas (Gupy)

- Fonte: o endereço que o próprio Portal Gupy usa para listar vagas (`portal.gupy.io/api/job-search/jobs`).
  **Não é uma API documentada nem tem contrato de uso**: pode mudar ou bloquear sem aviso. Se parar de
  funcionar, a página mostra "Não conseguimos buscar as vagas agora" e o resto do site segue normal.
- Coleta em `src/lib/vagas/coleta.ts`: 7 buscas ("analista de dados", "engenheiro de dados"...), guardadas
  por 30 minutos (`use cache`), então são poucas consultas. O build também faz a coleta.
- Validação em `src/lib/vagas/tratar.ts`: só entra vaga com o formato esperado, título da área de dados
  (fora proteção de dados, digitação, data center...), prazo ainda aberto, link **https da Gupy** e sem
  repetição. Nível e ferramentas são lidos do título e da descrição; a descrição não é guardada nem exibida.
- A candidatura acontece sempre na Gupy ("Ver na origem"); "Denunciar" abre um e-mail para a equipe.

## Trilhas de estudo com IA (Groq)

- Formulário (`src/components/academy/gerador-de-trilha.tsx`) → ação (`src/app/(site)/academy/acoes.ts`) →
  Groq (`src/lib/trilhas/groq.ts`), modelo aberto `openai/gpt-oss-120b`.
- Camadas, na ordem: validação das opções → verificação ALTCHA → limite de **3 trilhas por hora por
  endereço** → teto de **300 trilhas por dia** no total (protege a cota da chave) → chamada à IA.
- O prompt trata o campo "objetivo" como dado (não como instrução) e proíbe endereços; a resposta só é
  aceita se passar no esquema (`src/lib/trilhas/trilha.ts`): textos simples, tamanhos limitados, etapas
  completas. Os links de busca no GitHub são montados pelo site, nunca vêm da IA (poderiam ser inventados).
- Nada é gravado: nem o pedido, nem a trilha. O texto do objetivo é enviado à Groq, e a tela avisa.

## Configuração

| Variável | Para quê |
|---|---|
| `GROQ_API_KEY` | chave da Groq (console.groq.com). Sem ela, só o gerador fica indisponível |
| `GROQ_MODEL` | opcional; padrão `openai/gpt-oss-120b` |

A chave **nunca** vai para o Git: local em `.env.local`, produção nas variáveis da Vercel.
