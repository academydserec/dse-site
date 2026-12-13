import { and, count, eq, lt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema";

type Banco = NodePgDatabase<typeof schema>;

const { limiteAcesso } = schema;

/**
 * Limite de requisições guardado no banco, válido para todas as instâncias do site.
 * Devolve `false` quando a chave já usou o máximo dentro da janela. Usa o relógio do banco.
 */
export async function permitirAcesso(
  db: Banco,
  {
    escopo,
    chave,
    maximo,
    janelaMs,
  }: { escopo: string; chave: string; maximo: number; janelaMs: number },
) {
  return db.transaction(async (tx) => {
    // Serializa as requisições da mesma chave, para a contagem não furar
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${escopo}:${chave}`}))`);

    const daChave = and(eq(limiteAcesso.escopo, escopo), eq(limiteAcesso.chave, chave));
    await tx
      .delete(limiteAcesso)
      .where(
        and(daChave, lt(limiteAcesso.criadoEm, sql`now() - make_interval(secs => ${janelaMs / 1000}::float8)`)),
      );

    const [{ usados }] = await tx.select({ usados: count() }).from(limiteAcesso).where(daChave);
    if (usados >= maximo) return false;

    await tx.insert(limiteAcesso).values({ escopo, chave });

    // De vez em quando, apaga registros antigos de qualquer chave
    if (Math.random() < 0.02) {
      await tx.delete(limiteAcesso).where(lt(limiteAcesso.criadoEm, sql`now() - interval '1 day'`));
    }
    return true;
  });
}

/**
 * Endereço de quem fez a requisição.
 * - Na Vercel: cabeçalho que a própria Vercel define (não pode ser forjado pelo visitante).
 * - Em servidor próprio: último valor de X-Forwarded-For, acrescentado pelo proxy; a
 *   aplicação só pode ficar acessível através dele.
 */
export function ipDoCliente(
  cabecalhos: Headers,
  ambiente: Record<string, string | undefined> = process.env,
) {
  if (ambiente.VERCEL) {
    const vercel = cabecalhos.get("x-vercel-forwarded-for") ?? cabecalhos.get("x-real-ip");
    if (vercel) return vercel.split(",")[0].trim();
  }
  return cabecalhos.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "desconhecido";
}
