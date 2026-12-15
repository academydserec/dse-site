import { z } from "zod";
import { limpar, opcional } from "../formulario";
import { AREAS, HORAS, LIMITES, NIVEIS } from "./opcoes";

const escolha = <T extends string>(opcoes: Record<T, string>) =>
  z.preprocess(limpar, z.enum(Object.keys(opcoes) as [T, ...T[]], "Escolha uma opção."));

export const esquemaDePedido = z.object({
  area: escolha(AREAS),
  nivel: escolha(NIVEIS),
  horas: escolha(HORAS),
  objetivo: opcional(LIMITES.objetivo),
});

export type PedidoDeTrilha = z.output<typeof esquemaDePedido>;
export type Erros = Partial<Record<keyof z.input<typeof esquemaDePedido>, string>>;

export function validarPedido(dados: FormData) {
  const resultado = esquemaDePedido.safeParse(Object.fromEntries(dados));
  if (resultado.success) return { ok: true as const, pedido: resultado.data };
  const erros: Erros = {};
  for (const problema of resultado.error.issues) {
    erros[problema.path[0] as keyof Erros] ??= problema.message;
  }
  return { ok: false as const, erros };
}
