import { and, eq, inArray, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import type { Identidade } from "./google";

type Banco = NodePgDatabase<typeof schema>;
const { usuario, consentimento, forumTopico, forumResposta } = schema;

/** Texto provisório, aguardando revisão jurídica. A versão fica gravada junto com o aceite. */
export const AVISO_DO_PERFIL = {
  versao: "perfil-academy-rascunho-2",
  texto:
    "Autorizo a DSE a armazenar o meu nome e o meu e-mail da conta Google, as vagas que eu salvar e o meu progresso nas trilhas, para manter o meu perfil na Academy. Posso excluir o perfil a qualquer momento.",
} as const;

export type ResultadoDeEntrada =
  | { ok: true; usuarioId: string; novo: boolean }
  | { ok: false; motivo: "consentimento" };

/**
 * Entra (ou cria o perfil) a partir da identidade confirmada pelo Google. Quem já tem perfil entra direto;
 * quem não tem só ganha um perfil se tiver autorizado o uso dos dados, e o aceite fica registrado.
 */
export async function entrarComGoogle(
  db: Banco,
  identidade: Identidade,
  aceitou: boolean,
): Promise<ResultadoDeEntrada> {
  return db.transaction(async (tx) => {
    const [existente] = await tx.select().from(usuario).where(eq(usuario.googleSub, identidade.sub));
    if (existente) {
      await tx
        .update(usuario)
        .set({ email: identidade.email, nome: identidade.nome, ultimoAcessoEm: new Date() })
        .where(eq(usuario.id, existente.id));
      return { ok: true as const, usuarioId: existente.id, novo: false };
    }
    if (!aceitou) return { ok: false as const, motivo: "consentimento" as const };

    const consentimentoId = await consentimentoVigente(tx, {
      email: identidade.email,
      finalidade: "perfil_academy",
      origem: "academy",
      versaoDoTexto: AVISO_DO_PERFIL.versao,
    });
    const [criado] = await tx
      .insert(usuario)
      .values({
        googleSub: identidade.sub,
        email: identidade.email,
        nome: identidade.nome,
        consentimentoId,
        ultimoAcessoEm: new Date(),
      })
      .onConflictDoNothing({ target: usuario.googleSub })
      .returning({ id: usuario.id });
    if (criado) return { ok: true as const, usuarioId: criado.id, novo: true };
    // Duas entradas ao mesmo tempo: a outra criou primeiro
    const [outro] = await tx.select().from(usuario).where(eq(usuario.googleSub, identidade.sub));
    return { ok: true as const, usuarioId: outro.id, novo: false };
  });
}

/** Grava o nível e as ferramentas que a pessoa escolheu no perfil (já validados por lerPerfilProfissional). */
export async function salvarPerfilProfissional(
  db: Banco,
  usuarioId: string,
  perfil: { nivel: string | null; stacks: string[] },
) {
  await db.update(usuario).set({ nivel: perfil.nivel, stacks: perfil.stacks }).where(eq(usuario.id, usuarioId));
}

/** Direito de exclusão: apaga o perfil, as sessões, as vagas e as trilhas, e revoga o aceite. */
export async function excluirPerfil(db: Banco, usuarioId: string) {
  await db.transaction(async (tx) => {
    const [pessoa] = await tx.select({ email: usuario.email }).from(usuario).where(eq(usuario.id, usuarioId));
    if (!pessoa) return;
    // No fórum, o texto da pessoa é apagado; o tópico fica para não sumir a conversa dos outros
    await tx
      .update(forumTopico)
      .set({ titulo: "[tópico removido]", corpo: "[mensagem removida por quem escreveu]", autorId: null })
      .where(eq(forumTopico.autorId, usuarioId));
    await tx
      .update(forumResposta)
      .set({ corpo: "[mensagem removida por quem escreveu]", autorId: null })
      .where(eq(forumResposta.autorId, usuarioId));
    await tx.delete(usuario).where(eq(usuario.id, usuarioId)); // as demais tabelas saem em cascata
    // O registro do aceite fica (prova do que foi autorizado), mas encerrado
    await tx
      .update(consentimento)
      .set({ revogadoEm: new Date() })
      .where(
        and(
          eq(consentimento.email, pessoa.email),
          inArray(consentimento.finalidade, ["perfil_academy", "publicar_no_forum"]),
          isNull(consentimento.revogadoEm),
        ),
      );
  });
}
