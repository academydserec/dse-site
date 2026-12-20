import { and, eq, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import { AVISO_DO_RESUMO } from "./regras";

type Banco = NodePgDatabase<typeof schema>;
const { consentimento, usuario } = schema;

const ativo = (email: string) =>
  and(eq(consentimento.email, email), eq(consentimento.finalidade, "resumo_semanal"), isNull(consentimento.revogadoEm));

export async function estaAssinando(db: Banco, email: string) {
  const [linha] = await db.select({ id: consentimento.id }).from(consentimento).where(ativo(email));
  return Boolean(linha);
}

export async function assinar(db: Banco, email: string) {
  await db.transaction((tx) =>
    consentimentoVigente(tx, { email, finalidade: "resumo_semanal", origem: "academy", versaoDoTexto: AVISO_DO_RESUMO.versao }),
  );
}

export async function cancelar(db: Banco, email: string) {
  await db.update(consentimento).set({ revogadoEm: new Date() }).where(ativo(email.trim().toLowerCase()));
}

/** Quem aceitou o resumo, tem perfil (nível ou ferramentas) e ainda tem conta. */
export async function listarAssinantes(db: Banco, limite: number) {
  const linhas = await db
    .select({ nome: usuario.nome, email: usuario.email, nivel: usuario.nivel, stacks: usuario.stacks })
    .from(consentimento)
    .innerJoin(usuario, eq(usuario.email, consentimento.email))
    .where(and(eq(consentimento.finalidade, "resumo_semanal"), isNull(consentimento.revogadoEm)))
    .limit(limite);
  return linhas.filter((l) => l.nivel || l.stacks.length > 0);
}
