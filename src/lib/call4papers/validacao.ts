import { z } from "zod";
import {
  ehGithub,
  ehLinkedin,
  ehLinkHttps,
  limpar,
  marcado,
  obrigatorio,
  opcional,
} from "../formulario";
import { LIMITES } from "./avisos";

const quando = { when: () => true }; // mostra todos os erros juntos, sem esperar a correção

export const esquemaSubmissao = z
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
    githubUrl: opcional(LIMITES.githubUrl).refine(
      (v) => v === null || ehGithub(v),
      "Use o endereço completo do perfil, começando com https://github.com/",
    ),
    forma: z.preprocess(limpar, z.enum(["texto", "link"], "Escolha como enviar o texto.")),
    texto: opcional(LIMITES.texto),
    link: opcional(LIMITES.link),
    maiorDeIdade: marcado("No momento, só recebemos submissões de maiores de 18 anos."),
    autorizaDados: marcado("É preciso autorizar o armazenamento dos dados para enviar."),
    autorizaTexto: marcado("É preciso autorizar o acesso ao texto para enviar."),
  })
  .refine((s) => s.forma !== "texto" || s.texto !== null, {
    path: ["texto"],
    message: "Escreva o texto.",
    ...quando,
  })
  .refine((s) => s.forma !== "link" || (s.link !== null && ehLinkHttps(s.link)), {
    path: ["link"],
    message: "Informe o link do documento, começando com https://",
    ...quando,
  })
  // Só vale o que corresponde à forma escolhida
  .transform(({ forma, texto, link, ...resto }) => ({
    ...resto,
    texto: forma === "texto" ? texto : null,
    textoUrl: forma === "link" ? link : null,
  }));

export type Submissao = z.output<typeof esquemaSubmissao>;
export type Campo = keyof z.input<typeof esquemaSubmissao>;
export type Erros = Partial<Record<Campo, string>>;

export function validarSubmissao(dados: FormData) {
  const resultado = esquemaSubmissao.safeParse(Object.fromEntries(dados));
  if (resultado.success) return { ok: true as const, submissao: resultado.data };

  const erros: Erros = {};
  for (const problema of resultado.error.issues) {
    erros[problema.path[0] as Campo] ??= problema.message;
  }
  return { ok: false as const, erros };
}
