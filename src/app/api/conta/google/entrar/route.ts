import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { aleatorio, caminhoSeguro, lerConfigGoogle, urlDeAutorizacao } from "@/lib/conta/google";
import { cookieDoLogin, opcoesDoCookie } from "@/lib/conta/cookies";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";

/** Começa o login: guarda state, nonce e o verificador do PKCE num cookie e manda a pessoa ao Google. */
export async function GET(requisicao: NextRequest) {
  const retorno = caminhoSeguro(requisicao.nextUrl.searchParams.get("retorno"));
  const aceitou = requisicao.nextUrl.searchParams.get("aceito") === "on";
  const config = lerConfigGoogle();
  const voltar = (erro: string) =>
    NextResponse.redirect(
      new URL(`/conta/entrar?erro=${erro}&retorno=${encodeURIComponent(retorno)}`, config?.siteUrl ?? requisicao.url),
    );
  if (!config) return voltar("indisponivel");

  try {
    const dentroDoLimite = await permitirAcesso(getDb(), {
      escopo: "conta-login",
      chave: ipDoCliente(requisicao.headers),
      maximo: 20,
      janelaMs: 60 * 60 * 1000,
    });
    if (!dentroDoLimite) return voltar("limite");
  } catch {
    return voltar("falha");
  }

  const login = { state: aleatorio(), nonce: aleatorio(), verificador: aleatorio(), aceitou, retorno };
  const resposta = NextResponse.redirect(urlDeAutorizacao(config, login));
  resposta.cookies.set(cookieDoLogin(), Buffer.from(JSON.stringify(login)).toString("base64url"), opcoesDoCookie(600));
  return resposta;
}
