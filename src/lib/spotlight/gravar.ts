import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import { AVISO_DE_PRIVACIDADE } from "./opcoes";
import type { Proposta } from "./validacao";

/** Grava a proposta e o consentimento juntos: ou os dois entram, ou nenhum. */
export async function gravarProposta(db: NodePgDatabase<typeof schema>, proposta: Proposta) {
  // O aceite vira um registro em consentimento; maioridade segue na proposta
  const dados = { ...proposta, consentimento: undefined };

  await db.transaction(async (tx) => {
    const consentimentoId = await consentimentoVigente(tx, {
      email: dados.email,
      finalidade: "avaliar_proposta",
      origem: "spotlight",
      versaoDoTexto: AVISO_DE_PRIVACIDADE.versao,
    });
    await tx.insert(schema.propostaPalestra).values({ ...dados, consentimentoId });
  });
}
