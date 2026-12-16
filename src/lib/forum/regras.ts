import { z } from "zod";
import { limpar } from "../formulario";

export const CATEGORIAS = {
  duvidas: "Dúvidas",
  carreira: "Carreira e vagas",
  estudos: "Estudos e trilhas",
  projetos: "Projetos",
  comunidade: "Comunidade",
} as const;
export type Categoria = keyof typeof CATEGORIAS;

export const LIMITES_DO_FORUM = { titulo: 120, corpo: 4000, resposta: 3000, motivo: 300, links: 3 } as const;
/** Denúncias de pessoas diferentes que ocultam uma mensagem até a moderação olhar. */
export const DENUNCIAS_PARA_OCULTAR = 3;

export const REGRAS = [
  "Respeite as pessoas: sem ofensa, preconceito, assédio ou ataque pessoal.",
  "Fique no tema de dados, tecnologia, carreira e comunidade.",
  "Sem propaganda, corrente ou spam.",
  "Não publique dados pessoais (seus ou de outras pessoas), senhas ou chaves.",
  "Só compartilhe conteúdo que você pode compartilhar.",
];

/** Texto provisório, aguardando revisão jurídica. A versão fica gravada junto com o aceite. */
export const AVISO_DO_FORUM = {
  versao: "forum-rascunho-1",
  texto:
    "Li as regras e sei que o meu nome e o que eu escrever no fórum ficam públicos para qualquer visitante. A moderação pode ocultar mensagens e bloquear contas.",
} as const;

const links = (t: string) => (t.match(/https?:\/\/|www\./gi) ?? []).length;

const texto = (minimo: number, maximo: number, faltou: string) =>
  z.preprocess(
    limpar,
    z
      .string()
      .min(minimo, faltou)
      .max(maximo, `Use no máximo ${maximo} caracteres.`)
      .refine((t) => links(t) <= LIMITES_DO_FORUM.links, `Use no máximo ${LIMITES_DO_FORUM.links} links.`),
  );

export const esquemaDeTopico = z.object({
  categoria: z.preprocess(limpar, z.enum(Object.keys(CATEGORIAS) as [Categoria, ...Categoria[]], "Escolha uma categoria.")),
  titulo: texto(5, LIMITES_DO_FORUM.titulo, "O título precisa de pelo menos 5 caracteres."),
  corpo: texto(10, LIMITES_DO_FORUM.corpo, "Escreva pelo menos 10 caracteres."),
});
export const esquemaDeResposta = z.object({ corpo: texto(2, LIMITES_DO_FORUM.resposta, "Escreva a sua resposta.") });
export const esquemaDeMotivo = texto(3, LIMITES_DO_FORUM.motivo, "Diga o motivo da denúncia.");

/** Valida um formulário e devolve os dados ou a primeira mensagem de erro. */
export function validar<T>(esquema: z.ZodType<T>, dados: unknown): { ok: true; dados: T } | { ok: false; erro: string } {
  const r = esquema.safeParse(dados);
  return r.success ? { ok: true, dados: r.data } : { ok: false, erro: r.error.issues[0].message };
}

export const ehId = (valor: unknown): valor is string =>
  typeof valor === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);

/** Moderadores são definidos por e-mail (conta Google verificada) em FORUM_MODERADORES, separados por vírgula. */
export function ehModerador(email: string | undefined, lista = process.env.FORUM_MODERADORES) {
  if (!email || !lista) return false;
  return lista.split(",").some((m) => m.trim().toLowerCase() === email.toLowerCase());
}
