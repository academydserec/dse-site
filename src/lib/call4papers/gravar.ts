import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import { AVISO_DADOS, AVISO_TEXTO } from "./avisos";
import type { Submissao } from "./validacao";

/** Grava a submissão e as duas autorizações juntas: ou tudo entra, ou nada. */
export async function gravarSubmissao(
  db: NodePgDatabase<typeof schema>,
  submissao: Submissao,
  chamada: string,
) {
  await db.transaction(async (tx) => {
    const origem = "call4papers" as const;
    const consentimentoDadosId = await consentimentoVigente(tx, {
      email: submissao.email,
      finalidade: "avaliar_proposta",
      origem,
      versaoDoTexto: AVISO_DADOS.versao,
    });
    const consentimentoTextoId = await consentimentoVigente(tx, {
      email: submissao.email,
      finalidade: "acesso_ao_texto",
      origem,
      versaoDoTexto: AVISO_TEXTO.versao,
    });

    await tx.insert(schema.submissaoCall4papers).values({
      chamada,
      nome: submissao.nome,
      email: submissao.email,
      telefone: submissao.telefone,
      linkedinUrl: submissao.linkedinUrl,
      githubUrl: submissao.githubUrl,
      titulo: submissao.titulo,
      texto: submissao.resumo,
      textoUrl: submissao.textoUrl,
      maiorDeIdade: submissao.maiorDeIdade,
      consentimentoDadosId,
      consentimentoTextoId,
    });
  });
}
