import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { lerEnv } from "@/lib/env";
import * as schema from "./schema";
import { opcoesDeSsl } from "./ssl";

function criarDb() {
  const env = lerEnv();
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: opcoesDeSsl(),
    max: env.DATABASE_POOL_MAX ?? 10,
    // Devolve ao pooler as conexões paradas: instâncias de curta duração não as reutilizam
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 3000,
  });
  // Sem este tratamento, uma conexão ociosa que cai derruba o processo
  pool.on("error", (erro) => console.error("Conexão com o PostgreSQL perdida:", erro.message));
  return drizzle(pool, { schema });
}

// Reaproveita o pool entre recarregamentos do modo de desenvolvimento
const cache = globalThis as unknown as { db?: ReturnType<typeof criarDb> };

/** Conecta apenas no primeiro uso, para o build não depender do banco. */
export function getDb() {
  return (cache.db ??= criarDb());
}
