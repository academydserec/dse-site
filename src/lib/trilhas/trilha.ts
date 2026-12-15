import { z } from "zod";

/** Sem caracteres de controle nem espaços repetidos, e com tamanho máximo. */
const limpo = (texto: string, maximo: number) =>
  texto
    .replace(
      /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maximo);

const texto = (maximo: number) =>
  z
    .string()
    .transform((t) => limpo(t, maximo))
    .pipe(z.string().min(1));

const lista = (maximo: number, tamanho: number, minimo = 0) =>
  z
    .array(z.string())
    .transform((itens) =>
      itens
        .map((i) => limpo(i, tamanho))
        .filter(Boolean)
        .slice(0, maximo),
    )
    .pipe(z.array(z.string()).min(minimo));

/**
 * O que aceitamos da IA. Tudo é texto simples (nada de links ou HTML): o que passar do tamanho é cortado
 * e o que não tiver o formato esperado faz a resposta inteira ser recusada.
 */
export const esquemaDeTrilha = z.object({
  titulo: texto(120),
  resumo: texto(500),
  // O modelo às vezes intercala textos vazios entre as etapas: só objetos contam como etapa
  etapas: z.preprocess(
    (itens) =>
      Array.isArray(itens)
        ? itens.filter((i) => i && typeof i === "object")
        : itens,
    z
      .array(
        z.object({
          titulo: texto(100),
          semanas: z.coerce
            .number()
            .transform((n) => Math.min(12, Math.max(1, Math.round(n || 1)))),
          objetivos: lista(6, 160, 1),
          ferramentas: lista(8, 50),
          projeto: z.object({
            nome: texto(100),
            descricao: texto(400),
            entregavel: texto(200),
          }),
        }),
      )
      .min(3)
      .transform((etapas) => etapas.slice(0, 8)),
  ),
});

export type Trilha = z.output<typeof esquemaDeTrilha>;

/** Aceita a resposta da IA mesmo que venha dentro de um bloco ```json. */
export function lerTrilha(conteudo: string): Trilha | null {
  const sem = conteudo
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(sem);
  } catch {
    return null;
  }
  const resultado = esquemaDeTrilha.safeParse(json);
  return resultado.success ? resultado.data : null;
}

/** Busca de repositórios no GitHub: a IA não devolve links (poderiam ser inventados), então montamos a busca. */
export function buscaNoGithub(termo: string) {
  return `https://github.com/search?q=${encodeURIComponent(termo)}&type=repositories`;
}
