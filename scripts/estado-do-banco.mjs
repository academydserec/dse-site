/**
 * Mostra quantas migrações há no banco, quantas existem no código e se todas as tabelas têm RLS ligado.
 * Uso: node scripts/estado-do-banco.mjs [antes|depois]   (lê DATABASE_ADMIN_URL; não imprime nenhum dado das tabelas)
 * Com "depois", falha se faltar migração ou se alguma tabela estiver sem RLS.
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const momento = process.argv[2] ?? "antes";
const url = process.env.DATABASE_ADMIN_URL;
if (!url) {
  console.error("Defina DATABASE_ADMIN_URL.");
  process.exit(2);
}
const noCodigo = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")).entries.length;
const ssl = process.env.DATABASE_SSL === "require" ? { rejectUnauthorized: false } : undefined;
const cliente = new pg.Client({ connectionString: url, ssl });
await cliente.connect();
try {
  const existe = (await cliente.query("select to_regclass('drizzle.__drizzle_migrations') as t")).rows[0].t;
  const noBanco = existe ? Number((await cliente.query("select count(*) n from drizzle.__drizzle_migrations")).rows[0].n) : 0;
  const semRls = (await cliente.query("select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1")).rows.map((r) => r.relname);
  console.log(`[${momento}] migrações no banco: ${noBanco} | no código: ${noCodigo} | pendentes: ${Math.max(0, noCodigo - noBanco)}`);
  console.log(`[${momento}] tabelas sem RLS: ${semRls.length ? semRls.join(", ") : "nenhuma"}`);
  if (momento === "depois" && (noBanco < noCodigo || semRls.length > 0)) {
    console.error("Conferência falhou: há migrações pendentes ou tabelas sem RLS.");
    process.exitCode = 1;
  }
} finally {
  await cliente.end();
}
