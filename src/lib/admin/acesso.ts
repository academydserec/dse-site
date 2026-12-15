import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { RECURSOS } from "@/lib/recursos";
import { encerrarSessao, type UsuarioAdmin, usuarioDaSessao } from "./sessao";

const emProducao = process.env.NODE_ENV === "production";

// Em produção o prefixo __Host- obriga Secure, Path=/ e proíbe Domain: o cookie não vaza para subdomínios
export const NOME_DO_COOKIE = emProducao ? "__Host-dse_admin" : "dse_admin";

const opcoesDoCookie = { httpOnly: true, secure: emProducao, sameSite: "lax", path: "/" } as const;

export async function lerToken() {
  return (await cookies()).get(NOME_DO_COOKIE)?.value;
}

/** Quem está logado (ou null). Conferido no banco a cada requisição. */
export const usuarioAtual = cache(async (): Promise<UsuarioAdmin | null> => {
  if (!RECURSOS.admin) return null;
  const token = await lerToken();
  return token ? usuarioDaSessao(getDb(), token) : null;
});

/** Para páginas e ações: sem login válido, vai para a tela de entrada. */
export async function exigirAdmin() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/admin/entrar");
  return usuario;
}

export async function guardarCookie(token: string, expiraEm: Date) {
  (await cookies()).set(NOME_DO_COOKIE, token, { ...opcoesDoCookie, expires: expiraEm });
}

export async function sairDaSessao() {
  const token = await lerToken();
  if (token) await encerrarSessao(getDb(), token);
  (await cookies()).set(NOME_DO_COOKIE, "", { ...opcoesDoCookie, maxAge: 0 });
}
