import { and, eq, isNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema";

const { consentimento } = schema;

export type Transacao = Parameters<Parameters<NodePgDatabase<typeof schema>["transaction"]>[0]>[0];
export type NovoConsentimento = Pick<
  typeof consentimento.$inferInsert,
  "email" | "finalidade" | "origem" | "versaoDoTexto"
>;

/**
 * Devolve o id do consentimento ativo para o e-mail e a finalidade, criando-o se
 * não existir. Se a pessoa aceitou um texto mais novo, encerra o anterior e registra o atual.
 */
export async function consentimentoVigente(tx: Transacao, novo: NovoConsentimento) {
  const ativo = and(
    eq(consentimento.email, novo.email),
    eq(consentimento.finalidade, novo.finalidade),
    isNull(consentimento.revogadoEm),
  );

  // Só pode haver um consentimento ativo por e-mail e finalidade
  await tx.insert(consentimento).values(novo).onConflictDoNothing();
  let [vigente] = await tx.select().from(consentimento).where(ativo).for("update");

  if (vigente.versaoDoTexto !== novo.versaoDoTexto) {
    await tx
      .update(consentimento)
      .set({ revogadoEm: sql`clock_timestamp()` })
      .where(eq(consentimento.id, vigente.id));
    [vigente] = await tx.insert(consentimento).values(novo).returning();
  }
  return vigente.id;
}
