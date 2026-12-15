import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import { AVISO_DE_PRIVACIDADE, AVISO_NOVIDADES } from "./opcoes";
import type { Proposta } from "./validacao";

/** Grava a proposta e as autorizações juntas: ou tudo entra, ou nada. */
export async function gravarProposta(db: NodePgDatabase<typeof schema>, p: Proposta) {
  await db.transaction(async (tx) => {
    const consentimentoId = await consentimentoVigente(tx, {
      email: p.email,
      finalidade: "avaliar_proposta",
      origem: "spotlight",
      versaoDoTexto: AVISO_DE_PRIVACIDADE.versao,
    });

    // Novidades por e-mail: só registra quando a pessoa marcou a caixa
    if (p.novidades) {
      await consentimentoVigente(tx, {
        email: p.email,
        finalidade: "novidades_por_email",
        origem: "spotlight",
        versaoDoTexto: AVISO_NOVIDADES.versao,
      });
    }

    await tx.insert(schema.propostaPalestra).values({
      nome: p.nome,
      email: p.email,
      linkedinUrl: p.linkedinUrl,
      cidadeUf: p.cidadeUf,
      maiorDeIdade: p.maiorDeIdade,
      nivel: p.nivel,
      tipo: p.tipo,
      area: p.area,
      formato: p.formato,
      disponibilidade: p.disponibilidade,
      titulo: p.titulo,
      resumo: p.resumo,
      consentimentoId,
    });
  });
}
