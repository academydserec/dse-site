import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";

type Banco = NodePgDatabase<typeof schema>;

const { adminSessao, adminUsuario } = schema;

/** A sessão vale 8 horas, sem renovação: depois disso é preciso entrar de novo. */
export const DURACAO_DA_SESSAO_MS = 8 * 60 * 60 * 1000;

export type UsuarioAdmin = { id: string; email: string; nome: string | null };

export const novoToken = () => randomBytes(32).toString("base64url");
export const hashDoToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Cria a sessão e devolve o token (que só existe aqui e no cookie; o banco guarda o hash). */
export async function criarSessao(db: Banco, usuarioId: string) {
  const token = novoToken();
  const expiraEm = new Date(Date.now() + DURACAO_DA_SESSAO_MS);
  await db.insert(adminSessao).values({ tokenHash: hashDoToken(token), usuarioId, expiraEm });

  // De vez em quando, apaga as sessões que já expiraram
  if (Math.random() < 0.05) {
    await db.delete(adminSessao).where(lt(adminSessao.expiraEm, sql`now()`));
  }
  return { token, expiraEm };
}

/** Quem é o dono do token, se a sessão não expirou e a pessoa continua ativa. */
export async function usuarioDaSessao(db: Banco, token: string): Promise<UsuarioAdmin | null> {
  if (!token) return null;
  const [linha] = await db
    .select({ id: adminUsuario.id, email: adminUsuario.email, nome: adminUsuario.nome })
    .from(adminSessao)
    .innerJoin(adminUsuario, eq(adminUsuario.id, adminSessao.usuarioId))
    .where(
      and(
        eq(adminSessao.tokenHash, hashDoToken(token)),
        gt(adminSessao.expiraEm, sql`now()`),
        eq(adminUsuario.ativo, true),
      ),
    )
    .limit(1);
  return linha ?? null;
}

export async function encerrarSessao(db: Banco, token: string) {
  await db.delete(adminSessao).where(eq(adminSessao.tokenHash, hashDoToken(token)));
}

/** Derruba todas as sessões de uma pessoa (ex.: depois de trocar a senha). */
export async function encerrarSessoesDoUsuario(db: Banco, usuarioId: string) {
  await db.delete(adminSessao).where(eq(adminSessao.usuarioId, usuarioId));
}
