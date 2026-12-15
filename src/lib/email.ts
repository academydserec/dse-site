/**
 * Mensagem de erro para um e-mail, ou null se ele parece válido.
 * Puro e sem dependências: roda no navegador (aviso na hora) e no servidor (validação).
 */
export function mensagemDeEmail(valor: string): string | null {
  const email = valor.trim();
  if (!email) return "Informe o seu e-mail.";
  if (email.length > 254) return "E-mail longo demais.";
  if (!email.includes("@")) return "O e-mail precisa conter @ (ex.: nome@exemplo.com).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Informe um e-mail válido, como nome@exemplo.com.";
  }
  return null;
}

/** O que a pessoa digita no campo de e-mail: sem espaços e em minúsculas. */
export function normalizarEmailDigitado(texto: string) {
  return texto.replace(/\s+/g, "").toLowerCase();
}

export const DOMINIOS_COMUNS = [
  "gmail.com",
  "hotmail.com",
  "hotmail.com.br",
  "outlook.com",
  "outlook.com.br",
  "yahoo.com",
  "yahoo.com.br",
  "icloud.com",
  "live.com",
  "msn.com",
  "bol.com.br",
  "uol.com.br",
  "terra.com.br",
  "ig.com.br",
  "globo.com",
  "protonmail.com",
  "proton.me",
];

/** Distância de edição (inserir, apagar, trocar ou inverter duas letras vizinhas contam 1). */
function distancia(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/**
 * Sugere o e-mail corrigido quando o domínio parece um erro de digitação de um provedor comum
 * (ex.: gmial.com, gmail.con, hotmial.com). Devolve null se o domínio está certo ou é outro.
 */
export function sugerirEmail(valor: string): string | null {
  const email = valor.trim().toLowerCase();
  const arroba = email.lastIndexOf("@");
  if (arroba < 1) return null;
  const dominio = email.slice(arroba + 1);
  // Final do endereço errado em qualquer domínio: .con, .cm, .comm, .com.bt, .combr...
  const final = dominio
    .replace(/\.(con|cm|vom|xom|comm|copm|clm|ocm)$/, ".com")
    .replace(/\.(com\.(bt|b|rb|nr)|combr|com\.brr)$/, ".com.br");
  if (final !== dominio) return `${email.slice(0, arroba)}@${final}`;
  if (dominio.length < 6 || DOMINIOS_COMUNS.includes(dominio)) return null;

  let melhor: string | null = null;
  let menor = 2;
  for (const comum of DOMINIOS_COMUNS) {
    const d = distancia(dominio, comum);
    if (d < menor) {
      menor = d;
      melhor = comum;
    }
  }
  return melhor ? `${email.slice(0, arroba)}@${melhor}` : null;
}
