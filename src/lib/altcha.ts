import { createChallenge, randomInt, verifySolution } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import { lt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema";

const VALIDADE_MS = 20 * 60 * 1000;
const CUSTO = 5_000;

const segredos = (segredo: string) => ({
  hmacSignatureSecret: segredo,
  hmacKeySignatureSecret: `${segredo}:chave`,
});

export function criarDesafio(segredo: string, custo = CUSTO) {
  return createChallenge({
    algorithm: "PBKDF2/SHA-256",
    cost: custo,
    counter: randomInt(custo, custo * 2),
    deriveKey,
    expiresAt: new Date(Date.now() + VALIDADE_MS),
    ...segredos(segredo),
  });
}

/**
 * Confere a solução enviada pelo widget. Cada desafio vale uma única vez, e o registro
 * dos usados fica no banco para valer entre as instâncias do site.
 */
export async function conferirSolucao(
  db: NodePgDatabase<typeof schema>,
  segredo: string,
  conteudo: unknown,
) {
  if (typeof conteudo !== "string" || !conteudo) return false;

  let assinatura: string;
  try {
    const { challenge, solution } = JSON.parse(atob(conteudo));
    const resultado = await verifySolution({
      challenge,
      solution,
      deriveKey,
      ...segredos(segredo),
    });
    if (!resultado.verified) return false;
    assinatura = String(challenge.signature);
  } catch {
    return false; // conteúdo malformado
  }

  const { desafioAltchaUsado } = schema;
  const [novo] = await db
    .insert(desafioAltchaUsado)
    .values({ assinatura, expiraEm: new Date(Date.now() + VALIDADE_MS) })
    .onConflictDoNothing()
    .returning({ assinatura: desafioAltchaUsado.assinatura });

  // De vez em quando, apaga os que já expiraram
  if (Math.random() < 0.02) {
    await db.delete(desafioAltchaUsado).where(lt(desafioAltchaUsado.expiraEm, sql`now()`));
  }
  return novo !== undefined;
}
