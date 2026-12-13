// Banco de teste: PGlite (PostgreSQL embutido) com as migrações reais, sem precisar de Docker.
import { PGlite } from "@electric-sql/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../db/schema";

export async function criarBancoDeTeste() {
  const banco = drizzle(new PGlite(), { schema });
  await migrate(banco, { migrationsFolder: "drizzle" });
  return banco as unknown as NodePgDatabase<typeof schema>;
}
