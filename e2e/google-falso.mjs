// Google de mentira para os testes de ponta a ponta: faz o papel de "Entrar com Google", conferindo PKCE,
// state e redirecionamento como o de verdade, e entrega um id_token (sem assinatura) com a identidade escolhida.
//   GET /definir?email=&nome=&sub=  escolhe quem vai "entrar" na próxima vez
//   GET /auth  e  POST /token       os endereços que o site usa
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const PORTA = Number(process.env.GOOGLE_FALSO_PORTA ?? 9999);
const BASE = `http://localhost:${PORTA}`;
const SEGREDO = process.env.GOOGLE_CLIENT_SECRET ?? "segredo-falso-de-teste";
const codigos = new Map();
let pessoa = { sub: "google-sub-padrao", email: "padrao@exemplo.com", nome: "Pessoa Padrão" };

createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  if (url.pathname === "/saude") return res.end("ok");
  if (url.pathname === "/definir") {
    const p = url.searchParams;
    pessoa = { sub: p.get("sub") ?? `sub-${p.get("email")}`, email: p.get("email") ?? pessoa.email, nome: p.get("nome") ?? pessoa.nome };
    // Não repete na resposta o que veio na URL
    return res.end("ok");
  }
  if (url.pathname === "/auth") {
    const p = url.searchParams;
    if (p.get("code_challenge_method") !== "S256" || p.get("scope") !== "openid email profile") {
      res.statusCode = 400;
      return res.end("pedido inválido");
    }
    const code = randomBytes(8).toString("hex");
    codigos.set(code, { nonce: p.get("nonce"), challenge: p.get("code_challenge"), cliente: p.get("client_id"), redirect: p.get("redirect_uri"), pessoa });
    const volta = new URL(p.get("redirect_uri"));
    volta.searchParams.set("code", code);
    volta.searchParams.set("state", p.get("state"));
    res.statusCode = 302;
    res.setHeader("Location", volta.href);
    return res.end();
  }
  if (url.pathname === "/token" && req.method === "POST") {
    let corpo = "";
    for await (const c of req) corpo += c;
    const f = new URLSearchParams(corpo);
    const d = codigos.get(f.get("code"));
    codigos.delete(f.get("code"));
    const verificador = createHash("sha256").update(f.get("code_verifier") ?? "").digest("base64url");
    if (!d || d.challenge !== verificador || f.get("client_secret") !== SEGREDO || f.get("redirect_uri") !== d.redirect) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: "invalid_grant" }));
    }
    const agora = Math.floor(Date.now() / 1000);
    const carga = { iss: BASE, aud: d.cliente, exp: agora + 600, iat: agora, nonce: d.nonce, sub: d.pessoa.sub, email: d.pessoa.email, email_verified: true, name: d.pessoa.nome };
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ id_token: `e30.${Buffer.from(JSON.stringify(carga)).toString("base64url")}.assinatura`, access_token: "x" }));
  }
  res.statusCode = 404;
  res.end();
}).listen(PORTA, () => console.log("Google falso em", BASE));
