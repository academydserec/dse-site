import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { consentimentoVigente } from "../consentimento";
import { AVISO_DO_FORUM, DENUNCIAS_PARA_OCULTAR, type Categoria } from "./regras";

type Banco = NodePgDatabase<typeof schema>;
const { forumTopico, forumResposta, forumDenuncia, forumBloqueio, usuario, consentimento } = schema;

export const TOPICOS_POR_PAGINA = 20;

/** Pode escrever? Precisa ter aceitado as regras (na versão atual) e não estar bloqueada. */
export async function situacaoNoForum(db: Banco, usuarioId: string) {
  const [pessoa] = await db.select({ email: usuario.email, sub: usuario.googleSub }).from(usuario).where(eq(usuario.id, usuarioId));
  if (!pessoa) return { bloqueada: false, aceitou: false };
  const [bloqueio] = await db.select().from(forumBloqueio).where(eq(forumBloqueio.googleSub, pessoa.sub));
  const [aceite] = await db
    .select({ versao: consentimento.versaoDoTexto })
    .from(consentimento)
    .where(and(eq(consentimento.email, pessoa.email), eq(consentimento.finalidade, "publicar_no_forum"), isNull(consentimento.revogadoEm)));
  return { bloqueada: Boolean(bloqueio), aceitou: aceite?.versao === AVISO_DO_FORUM.versao };
}

export async function aceitarRegras(db: Banco, usuarioId: string) {
  await db.transaction(async (tx) => {
    const [pessoa] = await tx.select({ email: usuario.email }).from(usuario).where(eq(usuario.id, usuarioId));
    if (!pessoa) return;
    await consentimentoVigente(tx, { email: pessoa.email, finalidade: "publicar_no_forum", origem: "forum", versaoDoTexto: AVISO_DO_FORUM.versao });
  });
}

export async function listarTopicos(db: Banco, { categoria, pagina = 1 }: { categoria?: Categoria; pagina?: number }) {
  const filtro = and(eq(forumTopico.oculto, false), categoria ? eq(forumTopico.categoria, categoria) : undefined);
  const itens = await db
    .select({
      id: forumTopico.id,
      categoria: forumTopico.categoria,
      titulo: forumTopico.titulo,
      respostas: forumTopico.respostas,
      trancado: forumTopico.trancado,
      atividadeEm: forumTopico.atividadeEm,
      autor: usuario.nome,
    })
    .from(forumTopico)
    .leftJoin(usuario, eq(usuario.id, forumTopico.autorId))
    .where(filtro)
    .orderBy(desc(forumTopico.atividadeEm))
    .limit(TOPICOS_POR_PAGINA)
    .offset((Math.max(1, pagina) - 1) * TOPICOS_POR_PAGINA);
  const [{ total }] = await db.select({ total: count() }).from(forumTopico).where(filtro);
  return { itens, total };
}

/** O tópico e as respostas. Só a moderação vê o que está oculto. */
export async function lerTopico(db: Banco, id: string, moderacao = false) {
  const [topico] = await db
    .select({
      id: forumTopico.id,
      categoria: forumTopico.categoria,
      titulo: forumTopico.titulo,
      corpo: forumTopico.corpo,
      autorId: forumTopico.autorId,
      autor: usuario.nome,
      oculto: forumTopico.oculto,
      trancado: forumTopico.trancado,
      criadoEm: forumTopico.criadoEm,
    })
    .from(forumTopico)
    .leftJoin(usuario, eq(usuario.id, forumTopico.autorId))
    .where(eq(forumTopico.id, id));
  if (!topico || (topico.oculto && !moderacao)) return null;
  const respostas = await db
    .select({ id: forumResposta.id, corpo: forumResposta.corpo, autorId: forumResposta.autorId, autor: usuario.nome, oculto: forumResposta.oculto, criadoEm: forumResposta.criadoEm })
    .from(forumResposta)
    .leftJoin(usuario, eq(usuario.id, forumResposta.autorId))
    .where(and(eq(forumResposta.topicoId, id), moderacao ? undefined : eq(forumResposta.oculto, false)))
    .orderBy(asc(forumResposta.criadoEm))
    .limit(500);
  return { topico, respostas };
}

export async function criarTopico(db: Banco, autorId: string, dados: { categoria: Categoria; titulo: string; corpo: string }) {
  const [criado] = await db.insert(forumTopico).values({ ...dados, autorId }).returning({ id: forumTopico.id });
  return criado.id;
}

/** Responde, se o tópico existe, está visível e aberto. */
export async function responder(db: Banco, autorId: string, topicoId: string, corpo: string): Promise<"ok" | "fechado"> {
  return db.transaction(async (tx) => {
    const [topico] = await tx.select().from(forumTopico).where(eq(forumTopico.id, topicoId)).for("update");
    if (!topico || topico.oculto || topico.trancado) return "fechado";
    await tx.insert(forumResposta).values({ topicoId, autorId, corpo });
    await tx
      .update(forumTopico)
      .set({ respostas: sql`${forumTopico.respostas} + 1`, atividadeEm: sql`now()` })
      .where(eq(forumTopico.id, topicoId));
    return "ok";
  });
}

/** Registra a denúncia (uma por pessoa e mensagem). Com várias pessoas denunciando, a mensagem sai do ar até a análise. */
export async function denunciar(
  db: Banco,
  denuncianteId: string,
  { topicoId, respostaId, motivo }: { topicoId: string; respostaId: string | null; motivo: string },
) {
  await db.transaction(async (tx) => {
    if (respostaId) {
      const [r] = await tx.select().from(forumResposta).where(and(eq(forumResposta.id, respostaId), eq(forumResposta.topicoId, topicoId)));
      if (!r) return;
    } else {
      const [t] = await tx.select({ id: forumTopico.id }).from(forumTopico).where(eq(forumTopico.id, topicoId));
      if (!t) return;
    }
    await tx.insert(forumDenuncia).values({ denuncianteId, topicoId, respostaId, motivo }).onConflictDoNothing();
    const alvo = respostaId ? eq(forumDenuncia.respostaId, respostaId) : and(eq(forumDenuncia.topicoId, topicoId), isNull(forumDenuncia.respostaId));
    const [{ total }] = await tx.select({ total: count() }).from(forumDenuncia).where(and(alvo, isNull(forumDenuncia.resolvidaEm)));
    if (total >= DENUNCIAS_PARA_OCULTAR) {
      if (respostaId) await tx.update(forumResposta).set({ oculto: true }).where(eq(forumResposta.id, respostaId));
      else await tx.update(forumTopico).set({ oculto: true }).where(eq(forumTopico.id, topicoId));
    }
  });
}

// ---- moderação (quem chama confere antes se a pessoa é moderadora) ----

export const denunciasAbertas = (db: Banco) =>
  db
    .select({
      id: forumDenuncia.id,
      motivo: forumDenuncia.motivo,
      criadoEm: forumDenuncia.criadoEm,
      topicoId: forumDenuncia.topicoId,
      respostaId: forumDenuncia.respostaId,
      titulo: forumTopico.titulo,
      corpoDoTopico: forumTopico.corpo,
      corpoDaResposta: forumResposta.corpo,
      topicoOculto: forumTopico.oculto,
      respostaOculta: forumResposta.oculto,
    })
    .from(forumDenuncia)
    .innerJoin(forumTopico, eq(forumTopico.id, forumDenuncia.topicoId))
    .leftJoin(forumResposta, eq(forumResposta.id, forumDenuncia.respostaId))
    .where(isNull(forumDenuncia.resolvidaEm))
    .orderBy(asc(forumDenuncia.criadoEm))
    .limit(100);

/** Oculta ou restaura um tópico ou resposta e encerra as denúncias abertas sobre ele. */
export async function ocultar(db: Banco, topicoId: string, respostaId: string | null, oculto: boolean) {
  await db.transaction(async (tx) => {
    if (respostaId) await tx.update(forumResposta).set({ oculto }).where(and(eq(forumResposta.id, respostaId), eq(forumResposta.topicoId, topicoId)));
    else await tx.update(forumTopico).set({ oculto }).where(eq(forumTopico.id, topicoId));
    await tx
      .update(forumDenuncia)
      .set({ resolvidaEm: sql`now()` })
      .where(
        and(
          eq(forumDenuncia.topicoId, topicoId),
          respostaId ? eq(forumDenuncia.respostaId, respostaId) : isNull(forumDenuncia.respostaId),
          isNull(forumDenuncia.resolvidaEm),
        ),
      );
  });
}

export async function trancar(db: Banco, topicoId: string, trancado: boolean) {
  await db.update(forumTopico).set({ trancado }).where(eq(forumTopico.id, topicoId));
}

/** Impede a pessoa autora de escrever (ou libera de novo). */
export async function bloquearAutor(db: Banco, autorId: string, bloquear: boolean) {
  const [pessoa] = await db.select({ sub: usuario.googleSub }).from(usuario).where(eq(usuario.id, autorId));
  if (!pessoa) return;
  if (bloquear) await db.insert(forumBloqueio).values({ googleSub: pessoa.sub }).onConflictDoNothing();
  else await db.delete(forumBloqueio).where(eq(forumBloqueio.googleSub, pessoa.sub));
}
