import { z } from "zod";
import { ehLinkedin, limpar, marcado, obrigatorio, opcional } from "../formulario";
import { AREAS, FORMATOS, LIMITES, NIVEIS, TIPOS } from "./opcoes";

const chaves = <T extends string>(opcoes: Record<T, string>) => Object.keys(opcoes) as T[];

const escolha = <T extends string>(opcoes: Record<T, string>) =>
  z.preprocess(limpar, z.enum(chaves(opcoes), "Escolha uma opção."));

export const esquemaProposta = z
  .object({
    nome: obrigatorio(LIMITES.nome, "Informe o seu nome.", 2),
    email: z.preprocess(
      (v) => limpar(v).toLowerCase(),
      z.email("Informe um e-mail válido.").max(LIMITES.email, "E-mail longo demais."),
    ),
    linkedinUrl: opcional(LIMITES.linkedinUrl).refine(
      (v) => v === null || ehLinkedin(v),
      "Use o endereço completo do perfil, começando com https://www.linkedin.com/",
    ),
    cidadeUf: opcional(LIMITES.cidadeUf),
    tipo: escolha(TIPOS),
    nivel: escolha(NIVEIS),
    area: escolha(AREAS),
    formato: z.preprocess(
      (v) => limpar(v) || null,
      z.enum(chaves(FORMATOS), "Escolha uma opção.").nullable(),
    ),
    disponibilidade: opcional(LIMITES.disponibilidade),
    titulo: obrigatorio(LIMITES.titulo, "Informe um título."),
    resumo: obrigatorio(LIMITES.resumo, "Escreva um resumo."),
    maiorDeIdade: marcado("No momento, só recebemos propostas de maiores de 18 anos."),
    consentimento: marcado("É preciso autorizar o uso dos dados para enviar."),
  })
  .refine((p) => p.tipo !== "palestrar" || p.formato !== null, {
    path: ["formato"],
    message: "Escolha o formato.",
    // Mostra este erro junto com os demais, sem esperar que sejam corrigidos
    when: () => true,
  })
  // Formato e disponibilidade só fazem sentido para quem vai palestrar
  .transform((p) =>
    p.tipo === "palestrar" ? p : { ...p, formato: null, disponibilidade: null },
  );

export type Proposta = z.output<typeof esquemaProposta>;
export type Campo = keyof z.input<typeof esquemaProposta>;
export type Erros = Partial<Record<Campo, string>>;

export function validarProposta(dados: FormData) {
  const resultado = esquemaProposta.safeParse(Object.fromEntries(dados));
  if (resultado.success) return { ok: true as const, proposta: resultado.data };

  const erros: Erros = {};
  for (const problema of resultado.error.issues) {
    erros[problema.path[0] as Campo] ??= problema.message;
  }
  return { ok: false as const, erros };
}
