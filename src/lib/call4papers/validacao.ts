import { z } from "zod";
import {
  completarEndereco,
  ehGithub,
  emailObrigatorio,
  ehTelefone,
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
    email: emailObrigatorio(),
    telefone: opcional(LIMITES.telefone).refine(
      (v) => v === null || ehTelefone(v),
      "Use um telefone válido, com DDD. Ex.: (81) 91234-5678",
    ),
    linkedinUrl: opcional(LIMITES.linkedinUrl, (t) => completarEndereco(t)).refine(
      (v) => v === null || ehLinkedin(v),
      "Use o endereço completo do perfil, começando com https://www.linkedin.com/",
    ),
    githubUrl: opcional(LIMITES.githubUrl, (t) => completarEndereco(t, true)).refine(
      (v) => v === null || ehGithub(v),
      "Use o endereço completo do perfil, começando com https://github.com/",
    ),
    titulo: obrigatorio(LIMITES.titulo, "Informe o título do trabalho."),
    forma: z.preprocess(limpar, z.enum(["resumo", "link"], "Escolha como enviar o conteúdo.")),
    resumo: opcional(LIMITES.resumo),
    link: opcional(LIMITES.link, (t) => completarEndereco(t)),
    maiorDeIdade: marcado("No momento, só recebemos submissões de maiores de 18 anos."),
    autorizaDados: marcado("É preciso autorizar o armazenamento dos dados para enviar."),
    autorizaTexto: marcado("É preciso autorizar o acesso ao texto para enviar."),
  })
  .refine((s) => s.forma !== "resumo" || s.resumo !== null, {
    path: ["resumo"],
    message: "Escreva o resumo.",
    ...quando,
  })
  .refine((s) => s.forma !== "link" || (s.link !== null && ehLinkHttps(s.link)), {
    path: ["link"],
    message: "Informe o link do documento, começando com https://",
    ...quando,
  })
  // Só vale o que corresponde à forma escolhida
  .transform(({ forma, resumo, link, ...resto }) => ({
    ...resto,
    resumo: forma === "resumo" ? resumo : null,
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
