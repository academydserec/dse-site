import { readFileSync } from "node:fs";

/**
 * Opções de SSL do PostgreSQL, a partir do ambiente. Não coloque `sslmode` na URL.
 * - sem `DATABASE_SSL`: sem SSL (desenvolvimento, banco local)
 * - `require`: criptografa sem conferir o certificado do servidor
 * - `verify`: criptografa e confere o certificado usando `DATABASE_SSL_CA_FILE`
 */
export function opcoesDeSsl(origem: Record<string, string | undefined> = process.env) {
  switch (origem.DATABASE_SSL) {
    case undefined:
    case "":
      return undefined;
    case "require":
      return { rejectUnauthorized: false };
    case "verify": {
      const arquivo = origem.DATABASE_SSL_CA_FILE;
      if (!arquivo) throw new Error("DATABASE_SSL=verify exige DATABASE_SSL_CA_FILE.");
      return { rejectUnauthorized: true, ca: readFileSync(arquivo, "utf8") };
    }
    default:
      throw new Error("DATABASE_SSL deve ser vazio, require ou verify.");
  }
}
