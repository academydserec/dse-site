import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";

type Banco = NodePgDatabase<typeof schema>;
const { sessaoUsuario, usuario } = schema;

export const DURACAO_DA_SESSAO_MS = 30 * 24 * 60 * 60 * 1000;

/** Só o resumo do token vai para o banco: quem ler a tabela não consegue entrar como a pessoa. */
export const resumoDoToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function abrirSessao(db: Banco, usuarioId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessaoUsuario).values({
    tokenHash: resumoDoToken(token),
    usuarioId,
    expiraEm: sql`now() + make_interval(secs => ${DURACAO_DA_SESSAO_MS / 1000}::float8)`,
  });
  // De vez em quando, apaga sessões vencidas
  if (Math.random() < 0.02) {
    await db.delete(sessaoUsuario).where(sql`${sessaoUsuario.expiraEm} < now()`);
  }
  return token;
}

/** A pessoa dona da sessão, ou null se o token não existe ou venceu (usa o relógio do banco). */
export async function usuarioDaSessao(db: Banco, token: string) {
  if (!token || token.length > 200) return null;
  const [achado] = await db
    .select({ id: usuario.id, nome: usuario.nome, email: usuario.email, nivel: usuario.nivel, stacks: usuario.stacks })
    .from(sessaoUsuario)
    .innerJoin(usuario, eq(usuario.id, sessaoUsuario.usuarioId))
    .where(and(eq(sessaoUsuario.tokenHash, resumoDoToken(token)), gt(sessaoUsuario.expiraEm, sql`now()`)));
  return achado ?? null;
}

export async function encerrarSessao(db: Banco, token: string) {
  await db.delete(sessaoUsuario).where(eq(sessaoUsuario.tokenHash, resumoDoToken(token)));
}
