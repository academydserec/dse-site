import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { permitirAcesso } from "../limite";
import { conferirSenha, conferirSenhaFalsa } from "./senha";
import { criarSessao } from "./sessao";

type Banco = NodePgDatabase<typeof schema>;

const { adminUsuario } = schema;

const JANELA = 15 * 60 * 1000;

export type ResultadoDoLogin =
  | { ok: true; token: string; expiraEm: Date }
  | { ok: false; motivo: "credenciais" | "limite" };

/**
 * Confere e-mail e senha e abre a sessão. A resposta de erro é a mesma para e-mail desconhecido,
 * senha errada e pessoa desativada, e há limite de tentativas por endereço e por e-mail.
 */
export async function entrar(
  db: Banco,
  { email, senha, ip }: { email: string; senha: string; ip: string },
): Promise<ResultadoDoLogin> {
  const emailNormalizado = email.trim().toLowerCase();
  // O e-mail vai para a tabela de limites só como hash
  const chaveDoEmail = createHash("sha256").update(emailNormalizado).digest("hex");

  const dentroDoLimite =
    (await permitirAcesso(db, { escopo: "admin-login-ip", chave: ip, maximo: 20, janelaMs: JANELA })) &&
    (await permitirAcesso(db, { escopo: "admin-login-email", chave: chaveDoEmail, maximo: 5, janelaMs: JANELA }));
  if (!dentroDoLimite) return { ok: false, motivo: "limite" };

  const [usuario] = await db.select().from(adminUsuario).where(eq(adminUsuario.email, emailNormalizado));
  const senhaCerta = usuario
    ? await conferirSenha(senha, usuario.senhaHash)
    : await conferirSenhaFalsa(senha);
  if (!usuario || !senhaCerta || !usuario.ativo) return { ok: false, motivo: "credenciais" };

  await db.update(adminUsuario).set({ ultimoAcessoEm: sql`now()` }).where(eq(adminUsuario.id, usuario.id));
  const sessao = await criarSessao(db, usuario.id);
  return { ok: true, ...sessao };
}
