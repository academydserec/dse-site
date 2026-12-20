/** Administradores são definidos por e-mail (conta Google verificada) em ADMIN_EMAILS, separados por vírgula. */
export function ehAdministrador(email: string | undefined | null, lista = process.env.ADMIN_EMAILS) {
  if (!email || !lista) return false;
  return lista.split(",").some((e) => e.trim() !== "" && e.trim().toLowerCase() === email.toLowerCase());
}
