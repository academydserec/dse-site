import { describe, expect, it, vi } from "vitest";
import {
  caminhoSeguro,
  desafioPkce,
  FalhaDoGoogle,
  lerConfigGoogle,
  lerIdToken,
  trocarCodigo,
  urlDeAutorizacao,
} from "./google";

const config = lerConfigGoogle({
  GOOGLE_CLIENT_ID: "cliente-de-teste.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "segredo-de-teste-123",
  SITE_URL: "https://site.exemplo/",
  NODE_ENV: "production",
})!;

const AGORA = 1_800_000_000_000;
const token = (carga: Record<string, unknown>) =>
  `x.${Buffer.from(JSON.stringify(carga)).toString("base64url")}.y`;
const valido = {
  iss: "https://accounts.google.com",
  aud: config.clientId,
  exp: AGORA / 1000 + 600,
  iat: AGORA / 1000 - 10,
  nonce: "n1",
  sub: "1234567890",
  email: "Maria@Exemplo.COM",
  email_verified: true,
  name: "  Maria   Silva ",
};

describe("lerConfigGoogle", () => {
  it("monta os endereços a partir de SITE_URL", () => {
    expect(config.redirectUri).toBe("https://site.exemplo/api/conta/google/retorno");
    expect(config.siteUrl).toBe("https://site.exemplo");
  });

  it("devolve null quando falta configuração ou o site em produção não é https", () => {
    expect(lerConfigGoogle({ NODE_ENV: "production" })).toBeNull();
    expect(lerConfigGoogle({ GOOGLE_CLIENT_ID: "a".repeat(12), GOOGLE_CLIENT_SECRET: "b".repeat(12), SITE_URL: "http://site.exemplo", NODE_ENV: "production" })).toBeNull();
    expect(lerConfigGoogle({ GOOGLE_CLIENT_ID: "a".repeat(12), GOOGLE_CLIENT_SECRET: "b".repeat(12) })?.siteUrl).toBe("http://localhost:3000");
  });

  it("só aceita o Google de teste fora de produção", () => {
    const base = { GOOGLE_CLIENT_ID: "a".repeat(12), GOOGLE_CLIENT_SECRET: "b".repeat(12), SITE_URL: "https://site.exemplo", GOOGLE_OAUTH_TESTE_BASE: "http://localhost:9999" };
    expect(lerConfigGoogle({ ...base, NODE_ENV: "development" })?.token).toBe("http://localhost:9999/token");
    expect(lerConfigGoogle({ ...base, NODE_ENV: "production" })?.token).toBe("https://oauth2.googleapis.com/token");
  });
});

describe("PKCE e endereço de autorização", () => {
  it("calcula o desafio como no exemplo da RFC 7636", () => {
    expect(desafioPkce("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  it("pede só openid, e-mail e perfil, com state, nonce e PKCE", () => {
    const url = new URL(urlDeAutorizacao(config, { state: "s1", nonce: "n1", verificador: "v1" }));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      response_type: "code",
      scope: "openid email profile",
      state: "s1",
      nonce: "n1",
      code_challenge_method: "S256",
      code_challenge: desafioPkce("v1"),
      redirect_uri: config.redirectUri,
    });
  });
});

describe("lerIdToken", () => {
  it("devolve a identidade, com e-mail em minúsculas e nome limpo", () => {
    expect(lerIdToken(token(valido), config, "n1", AGORA)).toEqual({
      sub: "1234567890",
      email: "maria@exemplo.com",
      nome: "Maria Silva",
    });
  });

  it("recusa emissor, destinatário, validade, nonce ou e-mail não verificado errados", () => {
    const ruins: Record<string, unknown>[] = [
      { ...valido, iss: "https://evil.test" },
      { ...valido, aud: "outro-cliente" },
      { ...valido, aud: ["outro", "mais-um"] },
      { ...valido, exp: AGORA / 1000 - 3600 },
      { ...valido, iat: AGORA / 1000 + 3600 },
      { ...valido, nonce: "outro" },
      { ...valido, nonce: undefined },
      { ...valido, email_verified: false },
      { ...valido, email_verified: undefined },
      { ...valido, email: "semarroba" },
      { ...valido, sub: "" },
    ];
    for (const r of ruins) expect(lerIdToken(token(r), config, "n1", AGORA)).toBeNull();
  });

  it("aceita aud como lista que contém o cliente e e-mail_verified como texto", () => {
    expect(lerIdToken(token({ ...valido, aud: ["x", config.clientId], email_verified: "true" }), config, "n1", AGORA)).not.toBeNull();
  });

  it("recusa tokens malformados", () => {
    for (const t of ["", "a.b", "a.!!!.c", token({}), `x.${Buffer.from("não é json").toString("base64url")}.y`]) {
      expect(lerIdToken(t, config, "n1", AGORA)).toBeNull();
    }
  });
});

describe("trocarCodigo", () => {
  it("envia o código com o verificador e a chave secreta e devolve o id_token", async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id_token: "abc" })));
    expect(await trocarCodigo(config, "cod", "ver", buscar)).toBe("abc");
    const [url, init] = buscar.mock.calls[0];
    expect(url).toBe("https://oauth2.googleapis.com/token");
    const corpo = new URLSearchParams(init.body as URLSearchParams);
    expect(Object.fromEntries(corpo)).toMatchObject({ code: "cod", code_verifier: "ver", grant_type: "authorization_code", client_secret: config.clientSecret });
  });

  it("falha quando o Google recusa, não responde ou não manda id_token", async () => {
    await expect(trocarCodigo(config, "c", "v", vi.fn().mockResolvedValue(new Response("{}", { status: 400 })))).rejects.toBeInstanceOf(FalhaDoGoogle);
    await expect(trocarCodigo(config, "c", "v", vi.fn().mockRejectedValue(new Error("rede")))).rejects.toBeInstanceOf(FalhaDoGoogle);
    await expect(trocarCodigo(config, "c", "v", vi.fn().mockResolvedValue(new Response("{}")))).rejects.toBeInstanceOf(FalhaDoGoogle);
  });
});

describe("caminhoSeguro", () => {
  it("só volta para a Academy e o perfil", () => {
    expect(caminhoSeguro("/academy")).toBe("/academy");
    expect(caminhoSeguro("/academy#vagas")).toBe("/academy#vagas");
    expect(caminhoSeguro("/conta")).toBe("/conta");
    for (const ruim of ["https://evil.test", "//evil.test", "/\\evil.test", "/academy//x", "/outra", "", null, undefined, "javascript:alert(1)"]) {
      expect(caminhoSeguro(ruim)).toBe("/academy");
    }
  });
});
