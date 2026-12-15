// Nomes e opções dos cookies. Em produção (https) usam o prefixo __Host-, que o navegador só aceita
// com Secure, sem domínio e na raiz do site: não dá para outro subdomínio sobrescrevê-los.
const https = () => (process.env.SITE_URL ?? "").startsWith("https://");

export const cookieDeSessao = () => (https() ? "__Host-dse_sessao" : "dse_sessao");
export const cookieDoLogin = () => (https() ? "__Host-dse_login" : "dse_login");

export const opcoesDoCookie = (maxAgeSegundos: number) => ({
  httpOnly: true,
  secure: https(),
  // Lax: o cookie acompanha a volta do Google (navegação de topo), mas não requisições de outros sites
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSegundos,
});
