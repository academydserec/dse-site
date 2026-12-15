import { cookies } from "next/headers";
import { cache } from "react";
import { getDb } from "@/db";
import { cookieDeSessao } from "./cookies";
import { usuarioDaSessao } from "./sessao";

/** A pessoa logada, ou null. Qualquer falha (sem cookie, banco fora do ar) conta como "não logada". */
export const usuarioAtual = cache(async () => {
  // Fora do try: o Next usa uma exceção interna aqui para tornar a página dinâmica
  const token = (await cookies()).get(cookieDeSessao())?.value;
  if (!token) return null;
  try {
    return await usuarioDaSessao(getDb(), token);
  } catch {
    return null;
  }
});
