import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

/**
 * Login com Google (OpenID Connect, fluxo "authorization code" com PKCE).
 * O código só é trocado no servidor, junto com a chave secreta, e o token de identidade é conferido
 * (emissor, destinatário, validade, nonce e e-mail verificado) antes de qualquer coisa ser gravada.
 */

export type ConfigGoogle = {
  clientId: string;
  clientSecret: string;
  /** Endereço público do site, sem barra no fim (ex.: https://dse-community-site.vercel.app). */
  siteUrl: string;
  redirectUri: string;
  autorizacao: string;
  token: string;
  emissores: string[];
};

const esquema = z.object({
  GOOGLE_CLIENT_ID: z.string().min(10),
  GOOGLE_CLIENT_SECRET: z.string().min(10),
  SITE_URL: z.url({ protocol: /^https?$/ }),
});

/**
 * Lê a configuração do login. Devolve null se faltar algo (o resto do site segue funcionando).
 * Fora de produção, `GOOGLE_OAUTH_TESTE_BASE` aponta para um Google de mentira, só para testes locais.
 */
export function lerConfigGoogle(origem: Record<string, string | undefined> = process.env): ConfigGoogle | null {
  const producao = origem.NODE_ENV === "production";
  const lido = esquema.safeParse({
    ...origem,
    SITE_URL: origem.SITE_URL || (producao ? undefined : "http://localhost:3000"),
  });
  if (!lido.success) return null;
  const siteUrl = lido.data.SITE_URL.replace(/\/+$/, "");
  if (producao && !siteUrl.startsWith("https://")) return null;

  const teste = !producao ? origem.GOOGLE_OAUTH_TESTE_BASE?.replace(/\/+$/, "") : undefined;
  return {
    clientId: lido.data.GOOGLE_CLIENT_ID,
    clientSecret: lido.data.GOOGLE_CLIENT_SECRET,
    siteUrl,
    redirectUri: `${siteUrl}/api/conta/google/retorno`,
    autorizacao: teste ? `${teste}/auth` : "https://accounts.google.com/o/oauth2/v2/auth",
    token: teste ? `${teste}/token` : "https://oauth2.googleapis.com/token",
    emissores: teste ? [teste] : ["https://accounts.google.com", "accounts.google.com"],
  };
}

const base64url = (bytes: Buffer) => bytes.toString("base64url");

/** Valor aleatório para `state`, `nonce` e o verificador do PKCE. */
export const aleatorio = () => base64url(randomBytes(32));

/** PKCE (RFC 7636): o desafio enviado ao Google é o SHA-256 do verificador, que só nós conhecemos. */
export const desafioPkce = (verificador: string) =>
  base64url(createHash("sha256").update(verificador).digest());

export function urlDeAutorizacao(
  config: ConfigGoogle,
  { state, nonce, verificador }: { state: string; nonce: string; verificador: string },
) {
  const url = new URL(config.autorizacao);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: desafioPkce(verificador),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.href;
}

export class FalhaDoGoogle extends Error {}

/** Troca o código recebido pelo token de identidade, direto com o Google (servidor a servidor). */
export async function trocarCodigo(
  config: ConfigGoogle,
  codigo: string,
  verificador: string,
  buscar: typeof fetch = fetch,
): Promise<string> {
  let resposta: Response;
  try {
    resposta = await buscar(config.token, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: codigo,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
        code_verifier: verificador,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    throw new FalhaDoGoogle("sem resposta do Google");
  }
  if (!resposta.ok) throw new FalhaDoGoogle(`Google respondeu ${resposta.status}`);
  const corpo = (await resposta.json().catch(() => null)) as { id_token?: unknown } | null;
  if (typeof corpo?.id_token !== "string") throw new FalhaDoGoogle("resposta sem id_token");
  return corpo.id_token;
}

const esquemaDoToken = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  exp: z.number(),
  iat: z.number().optional(),
  nonce: z.string().optional(),
  sub: z.string().min(1).max(255),
  email: z.string().min(3).max(254),
  email_verified: z.union([z.boolean(), z.literal("true"), z.literal("false")]).optional(),
  name: z.string().optional(),
});

export type Identidade = { sub: string; email: string; nome: string };

const TOLERANCIA_S = 60;

/**
 * Confere o token de identidade e devolve quem é a pessoa. A assinatura não é verificada porque o token
 * veio direto do endereço do Google, por TLS, na troca do código (OpenID Connect Core, 3.1.3.7).
 * Devolve null se qualquer conferência falhar.
 */
export function lerIdToken(
  idToken: string,
  config: ConfigGoogle,
  nonceEsperado: string,
  agoraMs = Date.now(),
): Identidade | null {
  const partes = idToken.split(".");
  if (partes.length !== 3) return null;
  let carga: unknown;
  try {
    carga = JSON.parse(Buffer.from(partes[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const lida = esquemaDoToken.safeParse(carga);
  if (!lida.success) return null;
  const t = lida.data;

  const agora = agoraMs / 1000;
  const destinatarios = Array.isArray(t.aud) ? t.aud : [t.aud];
  if (!config.emissores.includes(t.iss)) return null;
  if (!destinatarios.includes(config.clientId)) return null;
  if (t.exp < agora - TOLERANCIA_S) return null;
  if (t.iat !== undefined && t.iat > agora + TOLERANCIA_S) return null;
  if (!t.nonce || t.nonce !== nonceEsperado) return null;
  if (t.email_verified !== true && t.email_verified !== "true") return null;

  const email = t.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  const nome = (t.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120) || email.split("@")[0];
  return { sub: t.sub, email, nome };
}

/** Só volta para páginas da Academy e do perfil: nunca para endereços de fora. */
export function caminhoSeguro(valor: string | null | undefined, padrao = "/academy") {
  if (!valor || !/^\/(academy|conta|forum)(?:[/?#][^\\]*)?$/.test(valor) || valor.includes("//")) return padrao;
  return valor;
}
