import { z } from "zod";
import { ehLinkHttps, limpar, marcado, obrigatorio, opcional } from "../formulario";

export const TIPOS_DE_PARCEIRO = {
  empresa: "Empresa",
  comunidade: "Comunidade",
} as const;

export const LIMITES = {
  organizacao: 120,
  contato: 120,
  email: 254,
  telefone: 30,
  site: 200,
  mensagem: 2000,
} as const;

export const esquemaPedido = z.object({
  organizacao: obrigatorio(LIMITES.organizacao, "Informe o nome da organização.", 2),
  tipo: z.preprocess(
    limpar,
    z.enum(Object.keys(TIPOS_DE_PARCEIRO) as [keyof typeof TIPOS_DE_PARCEIRO], "Escolha uma opção."),
  ),
  contato: obrigatorio(LIMITES.contato, "Informe o seu nome.", 2),
  email: z.preprocess(
    (v) => limpar(v).toLowerCase(),
    z.email("Informe um e-mail válido.").max(LIMITES.email, "E-mail longo demais."),
  ),
  telefone: opcional(LIMITES.telefone),
  site: opcional(LIMITES.site).refine(
    (v) => v === null || ehLinkHttps(v),
    "Use o endereço completo, começando com https://",
  ),
  mensagem: obrigatorio(LIMITES.mensagem, "Conte como você quer apoiar a DSE."),
  autoriza: marcado("É preciso autorizar o contato para enviar."),
});

export type Pedido = z.output<typeof esquemaPedido>;
export type Campo = keyof z.input<typeof esquemaPedido>;
export type Erros = Partial<Record<Campo, string>>;

export function validarPedido(dados: FormData) {
  const resultado = esquemaPedido.safeParse(Object.fromEntries(dados));
  if (resultado.success) return { ok: true as const, pedido: resultado.data };

  const erros: Erros = {};
  for (const problema of resultado.error.issues) {
    erros[problema.path[0] as Campo] ??= problema.message;
  }
  return { ok: false as const, erros };
}
