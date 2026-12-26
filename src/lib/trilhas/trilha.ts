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

/** Contexto da etapa: campos opcionais (trilhas antigas não têm) e que nunca invalidam a trilha. */
const listaOpcional = (maximo: number, tamanho: number) =>
  z
    .array(z.string())
    .transform((itens) => itens.map((i) => limpo(i, tamanho)).filter(Boolean).slice(0, maximo))
    .optional()
    .catch(undefined);

/**
 * O que aceitamos da IA. Tudo é texto simples (nada de links ou HTML): o que passar do tamanho é cortado
 * e o que não tiver o formato esperado faz a resposta inteira ser recusada.
 */
/** Em que a trilha se baseou: o que as vagas da semana pedem. Calculado por nós (scripts/atualizar-semanal.mts). */
export const esquemaDeBase = z.object({
  vagas: z.number().int().nonnegative(),
  escopo: z.enum(["nível", "área", "geral"]),
  ferramentas: z.array(z.tuple([z.string().max(40), z.number().int().nonnegative()])).max(12),
  competencias: z.array(z.tuple([z.string().max(60), z.number().int().nonnegative()])).max(12),
});
export type BaseDaTrilha = z.output<typeof esquemaDeBase>;

export const esquemaDeTrilha = z.object({
  titulo: texto(120),
  resumo: texto(500),
  base: esquemaDeBase.optional().catch(undefined),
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
          // Por que a etapa importa nas vagas
          porque: z
            .string()
            .transform((t) => limpo(t, 500) || undefined)
            .optional()
            .catch(undefined),
          topicos: listaOpcional(8, 220),
          passos: listaOpcional(6, 240),
          pronto: listaOpcional(5, 200),
          ondeEstudar: listaOpcional(4, 100),
          // Conselho de mentor (o que priorizar, erro comum, como mostrar em entrevista); opcional
          dica: z
            .string()
            .transform((t) => limpo(t, 280) || undefined)
            .optional(),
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

/** Ideia de projeto sugerida para uma área, a partir do que as vagas pedem. */
export const esquemaDeProjeto = z.object({
  nome: texto(100),
  problema: texto(400),
  dados: texto(300),
  ferramentas: lista(8, 50),
  passos: lista(6, 200, 2),
  entregaveis: lista(5, 200, 1),
});

export type IdeiaDeProjeto = z.output<typeof esquemaDeProjeto>;

/** Lê o JSON da IA (mesmo dentro de um bloco ```json) e devolve null se não for JSON. */
function lerJson(conteudo: string): unknown {
  const sem = conteudo.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(sem);
  } catch {
    return null;
  }
}

/** A trilha, se a resposta da IA passar no esquema; senão, null. */
export function lerTrilha(conteudo: string): Trilha | null {
  const resultado = esquemaDeTrilha.safeParse(lerJson(conteudo));
  return resultado.success ? resultado.data : null;
}

export function lerProjeto(conteudo: string): IdeiaDeProjeto | null {
  const resultado = esquemaDeProjeto.safeParse(lerJson(conteudo));
  return resultado.success ? resultado.data : null;
}

/** Busca de repositórios no GitHub: a IA não devolve links (poderiam ser inventados), então montamos a busca. */
export function buscaNoGithub(termo: string) {
  return `https://github.com/search?q=${encodeURIComponent(termo)}&type=repositories`;
}
