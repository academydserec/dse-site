import { z } from "zod";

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

export const opcional = (maximo: number) =>
  z.preprocess(
    limpar,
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

/** Endereço https, sem usuário e senha embutidos. */
export function ehLinkHttps(valor: string) {
  const url = URL.parse(valor);
  return url?.protocol === "https:" && !url.username && !url.password;
}
