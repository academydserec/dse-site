import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { cookieDeSessao, cookieDoLogin, opcoesDoCookie } from "@/lib/conta/cookies";
import { caminhoSeguro, lerConfigGoogle, lerIdToken, trocarCodigo } from "@/lib/conta/google";
import { abrirSessao, DURACAO_DA_SESSAO_MS } from "@/lib/conta/sessao";
import { entrarComGoogle } from "@/lib/conta/usuarios";

type Login = { state: string; nonce: string; verificador: string; aceitou: boolean; retorno: string };

function lerCookie(valor: string | undefined): Login | null {
  if (!valor) return null;
  try {
    const l = JSON.parse(Buffer.from(valor, "base64url").toString("utf8")) as Partial<Login>;
    if (typeof l.state !== "string" || typeof l.nonce !== "string" || typeof l.verificador !== "string") return null;
    return { state: l.state, nonce: l.nonce, verificador: l.verificador, aceitou: l.aceitou === true, retorno: caminhoSeguro(l.retorno) };
  } catch {
    return null;
  }
}

/** Volta do Google: confere state e identidade, cria ou encontra o perfil e abre a sessão. */
export async function GET(requisicao: NextRequest) {
  const config = lerConfigGoogle();
  const login = lerCookie(requisicao.cookies.get(cookieDoLogin())?.value);
  const retorno = login?.retorno ?? "/academy";

  const terminar = (resposta: NextResponse) => {
    // O cookie do login vale uma vez só
    resposta.cookies.set(cookieDoLogin(), "", opcoesDoCookie(0));
    return resposta;
  };
  const voltar = (erro: string) =>
    terminar(
      NextResponse.redirect(
        new URL(`/conta/entrar?erro=${erro}&retorno=${encodeURIComponent(retorno)}`, config?.siteUrl ?? requisicao.url),
      ),
    );

  if (!config) return voltar("indisponivel");
  const params = requisicao.nextUrl.searchParams;
  if (params.get("error")) return voltar("cancelado");
  const codigo = params.get("code");
  if (!login || !codigo || params.get("state") !== login.state) return voltar("falha");

  try {
    const idToken = await trocarCodigo(config, codigo, login.verificador);
    const identidade = lerIdToken(idToken, config, login.nonce);
    if (!identidade) return voltar("falha");

    const db = getDb();
    const entrada = await entrarComGoogle(db, identidade, login.aceitou);
    if (!entrada.ok) return voltar("consentimento");

    const token = await abrirSessao(db, entrada.usuarioId);
    const resposta = NextResponse.redirect(new URL(login.retorno, config.siteUrl));
    resposta.cookies.set(cookieDeSessao(), token, opcoesDoCookie(DURACAO_DA_SESSAO_MS / 1000));
    return terminar(resposta);
  } catch (falha) {
    console.error("Falha no login com Google:", falha instanceof Error ? falha.name : "desconhecida");
    return voltar("falha");
  }
}
