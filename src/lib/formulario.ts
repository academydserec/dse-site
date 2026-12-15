import { z } from "zod";
import { mensagemDeEmail } from "./email";

// O PostgreSQL não aceita o caractere nulo; o navegador envia quebras como CRLF
export const limpar = (valor: unknown) =>
  typeof valor === "string"
    ? valor.replaceAll("\0", "").replaceAll("\r\n", "\n").trim()
    : "";

export const obrigatorio = (maximo: number, mensagem: string, minimo = 1) =>
  z.preprocess(
    limpar,
    z
      .string()
      .min(minimo, mensagem)
      .max(maximo, `Use no máximo ${maximo} caracteres.`),
  );

/**
 * Aceita o endereço do jeito que a pessoa costuma digitar: sem https://, com http:// ou, no GitHub,
 * só o usuário (@usuario). Devolve o endereço completo; o que não parece endereço fica como veio.
 */
export function completarEndereco(valor: string, github = false) {
  const texto = valor.trim();
  if (!texto) return texto;
  if (github && /^@?[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(texto)) {
    return `https://github.com/${texto.replace(/^@/, "")}`;
  }
  if (/^http:\/\//i.test(texto)) return texto.replace(/^http:/i, "https:");
  if (/^[a-z][a-z0-9+.-]*:/i.test(texto)) return texto;
  return /^[^\s/]+\.[^\s/]{2,}/.test(texto) ? `https://${texto}` : texto;
}

export const opcional = (maximo: number, preparar: (texto: string) => string = (t) => t) =>
  z.preprocess(
    (v) => preparar(limpar(v)),
    z
      .string()
      .max(maximo, `Use no máximo ${maximo} caracteres.`)
      .transform((v) => v || null),
  );

export const marcado = (mensagem: string) =>
  z.literal("on", mensagem).transform(() => true);

export function ehLinkedin(valor: string) {
  const url = URL.parse(valor);
  return (
    url?.protocol === "https:" &&
    (url.hostname === "linkedin.com" || url.hostname.endsWith(".linkedin.com"))
  );
}

export function ehGithub(valor: string) {
  const url = URL.parse(valor);
  return (
    url?.protocol === "https:" &&
    (url.hostname === "github.com" || url.hostname === "www.github.com")
  );
}

/** E-mail obrigatório, em minúsculas, com mensagem clara (ex.: quando falta o @). */
export const emailObrigatorio = () =>
  z.preprocess(
    (v) => limpar(v).toLowerCase(),
    z
      .string()
      .superRefine((valor, ctx) => {
        const mensagem = mensagemDeEmail(valor);
        if (mensagem) ctx.addIssue({ code: "custom", message: mensagem });
      })
      // O formato final fica a cargo do zod, que cobre casos que a regra simples não pega
      .pipe(z.email("Informe um e-mail válido, como nome@exemplo.com.")),
  );

/** Telefone com DDD (e DDI, se tiver): só dígitos, espaços, +, ( ), - e ponto; de 10 a 15 dígitos. */
export function ehTelefone(valor: string) {
  const digitos = valor.replace(/\D/g, "").length;
  return /^[+\d\s().-]+$/.test(valor) && digitos >= 10 && digitos <= 15;
}

const UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]);

/** "Recife", "Recife - PE", "Recife/PE" ou "São José do Rio Preto, SP": sem números, UF existente. */
export function ehCidadeUf(valor: string) {
  const texto = valor.trim();
  if (texto.length < 2) return false;
  // Palavras separadas por espaço ou hífen colado nas letras; a UF vem depois de "-", "," ou "/"
  const partes = /^(\p{L}[\p{L}.'’]*(?:[\s-]\p{L}[\p{L}.'’]*)*)\s*(?:[-,/]\s*([A-Za-z]{2}))?$/u.exec(texto);
  if (!partes) return false;
  return !partes[2] || UFS.has(partes[2].toUpperCase());
}

/** Endereço https, sem usuário e senha embutidos. */
export function ehLinkHttps(valor: string) {
  const url = URL.parse(valor);
  return url?.protocol === "https:" && !url.username && !url.password;
}
