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
