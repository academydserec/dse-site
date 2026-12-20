/**
 * Confere que o site publicado está de pé: as páginas principais respondem, o conteúdo esperado aparece e os
 * cabeçalhos de segurança estão presentes. Tenta algumas vezes (o deploy pode levar segundos para propagar).
 *
 * Uso: node scripts/verificar-site.mjs https://dse-community-site.vercel.app
 * Sai com código 1 se algo falhar; o deploy usa isso para voltar à versão anterior.
 */
const base = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Informe o endereço do site, por exemplo: node scripts/verificar-site.mjs https://exemplo.com");
  process.exit(2);
}

/** [caminho, status esperado, texto que precisa aparecer (ou null)] */
const VERIFICACOES = [
  ["/", 200, "Do primeiro passo à liderança em dados"],
  ["/api/health", 200, null],
  ["/academy", 200, "Portal de Vagas em Dados"],
  ["/eventos", 200, "Eventos"],
  ["/impacto", 200, "A DSE em números"],
  ["/spotlight", 200, "Spotlight"],
  ["/parcerias", 200, null],
  ["/robots.txt", 200, "Disallow: /admin"],
  ["/sitemap.xml", 200, "<urlset"],
  ["/eventos/data-talks-2026/calendario.ics", 200, "BEGIN:VCALENDAR"],
  ["/eventos/pagina-que-nao-existe", 404, null],
  ["/admin/propostas/exportar", 404, null], // área restrita: para quem não entrou, não existe
];

const TENTATIVAS = Number(process.env.VERIFICAR_TENTATIVAS ?? 6);
const PAUSA_MS = 10_000;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function conferir([caminho, status, texto]) {
  const resposta = await fetch(base + caminho, { redirect: "manual", signal: AbortSignal.timeout(30_000) });
  if (resposta.status !== status) return `esperava ${status}, veio ${resposta.status}`;
  if (texto && !(await resposta.text()).includes(texto)) return `não encontrei o texto "${texto}"`;
  if (caminho === "/" && resposta.headers.get("x-content-type-options") !== "nosniff") return "faltou o cabeçalho X-Content-Type-Options";
  return null;
}

let pendentes = [...VERIFICACOES];
let problemas = new Map();
for (let tentativa = 1; tentativa <= TENTATIVAS && pendentes.length > 0; tentativa++) {
  problemas = new Map();
  for (const v of pendentes) {
    const problema = await conferir(v).catch((e) => `erro de rede (${e.name})`);
    if (problema) problemas.set(v[0], problema);
  }
  pendentes = pendentes.filter((v) => problemas.has(v[0]));
  if (pendentes.length > 0 && tentativa < TENTATIVAS) {
    console.log(`Tentativa ${tentativa}: ${pendentes.length} verificação(ões) pendente(s); aguardando...`);
    await dormir(PAUSA_MS);
  }
}

for (const [caminho] of VERIFICACOES) console.log(`${problemas.has(caminho) ? "FALHOU" : "ok    "} ${caminho}${problemas.has(caminho) ? ` — ${problemas.get(caminho)}` : ""}`);
if (problemas.size > 0) {
  console.error(`\n${problemas.size} de ${VERIFICACOES.length} verificações falharam.`);
  process.exit(1);
}
console.log(`\nTudo certo: ${VERIFICACOES.length} verificações passaram em ${base}.`);
