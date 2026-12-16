import { and, count, desc, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import type { Trilha } from "../trilhas/trilha";
import type { Vaga } from "../vagas/tratar";

type Banco = NodePgDatabase<typeof schema>;
const { vagaSalva, trilhaSalva } = schema;

export const MAXIMO_DE_VAGAS = 50;
export const MAXIMO_DE_TRILHAS = 20;

export async function idsDasVagasSalvas(db: Banco, usuarioId: string) {
  const linhas = await db.select({ vagaId: vagaSalva.vagaId }).from(vagaSalva).where(eq(vagaSalva.usuarioId, usuarioId));
  return linhas.map((l) => l.vagaId);
}

export const listarVagasSalvas = (db: Banco, usuarioId: string) =>
  db.select().from(vagaSalva).where(eq(vagaSalva.usuarioId, usuarioId)).orderBy(desc(vagaSalva.salvaEm));

/** Salva a vaga, ou tira dos salvos se já estava. Guarda uma cópia, pois a vaga some da Gupy ao expirar. */
export async function alternarVagaSalva(
  db: Banco,
  usuarioId: string,
  vaga: Vaga,
): Promise<{ salva: boolean } | { erro: "limite" }> {
  return db.transaction(async (tx) => {
    const daPessoa = and(eq(vagaSalva.usuarioId, usuarioId), eq(vagaSalva.vagaId, vaga.id));
    const removidas = await tx.delete(vagaSalva).where(daPessoa).returning({ id: vagaSalva.id });
    if (removidas.length > 0) return { salva: false };

    const [{ total }] = await tx.select({ total: count() }).from(vagaSalva).where(eq(vagaSalva.usuarioId, usuarioId));
    if (total >= MAXIMO_DE_VAGAS) return { erro: "limite" as const };
    await tx
      .insert(vagaSalva)
      .values({
        usuarioId,
        vagaId: vaga.id,
        titulo: vaga.titulo,
        empresa: vaga.empresa,
        local: vaga.local,
        nivel: vaga.nivel,
        stack: vaga.stack,
        url: vaga.url,
      })
      .onConflictDoNothing();
    return { salva: true };
  });
}

export async function removerVagaSalva(db: Banco, usuarioId: string, vagaId: number) {
  await db.delete(vagaSalva).where(and(eq(vagaSalva.usuarioId, usuarioId), eq(vagaSalva.vagaId, vagaId)));
}

export const listarTrilhas = (db: Banco, usuarioId: string) =>
  db.select().from(trilhaSalva).where(eq(trilhaSalva.usuarioId, usuarioId)).orderBy(desc(trilhaSalva.criadaEm));

export async function salvarTrilha(
  db: Banco,
  usuarioId: string,
  { vagaId, area, trilha }: { vagaId: number | null; area: string; trilha: Trilha },
): Promise<{ id: string } | { erro: "limite" }> {
  return db.transaction(async (tx) => {
    const [{ total }] = await tx.select({ total: count() }).from(trilhaSalva).where(eq(trilhaSalva.usuarioId, usuarioId));
    if (total >= MAXIMO_DE_TRILHAS) return { erro: "limite" as const };
    const [criada] = await tx
      .insert(trilhaSalva)
      .values({ usuarioId, vagaId, area, titulo: trilha.titulo, conteudo: trilha })
      .returning({ id: trilhaSalva.id });
    return { id: criada.id };
  });
}

/** Etapas concluídas guardadas com a trilha: só índices válidos, sem repetição e em ordem. */
export function etapasConcluidas(conteudo: unknown): number[] {
  const c = conteudo as { concluidas?: unknown; etapas?: unknown } | null;
  const total = Array.isArray(c?.etapas) ? c.etapas.length : 0;
  if (!Array.isArray(c?.concluidas)) return [];
  const validas = c.concluidas.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < total);
  return [...new Set(validas)].sort((a, b) => a - b);
}

/** Marca ou desmarca uma etapa de uma trilha da própria pessoa. Devolve null se a trilha ou a etapa não existem. */
export async function marcarEtapa(db: Banco, usuarioId: string, id: string, indice: number, feita: boolean) {
  return db.transaction(async (tx) => {
    const daPessoa = and(eq(trilhaSalva.usuarioId, usuarioId), eq(trilhaSalva.id, id));
    // Trava a linha: duas marcações ao mesmo tempo não se apagam
    const [linha] = await tx.select().from(trilhaSalva).where(daPessoa).for("update");
    const etapas = (linha?.conteudo as { etapas?: unknown } | null)?.etapas;
    if (!linha || !Array.isArray(etapas) || !Number.isInteger(indice) || indice < 0 || indice >= etapas.length) return null;

    const concluidas = new Set(etapasConcluidas(linha.conteudo));
    if (feita) concluidas.add(indice);
    else concluidas.delete(indice);
    const conteudo = { ...(linha.conteudo as object), concluidas: [...concluidas].sort((a, b) => a - b) };
    await tx.update(trilhaSalva).set({ conteudo }).where(daPessoa);
    return conteudo.concluidas;
  });
}

export async function excluirTrilha(db: Banco, usuarioId: string, id: string) {
  await db.delete(trilhaSalva).where(and(eq(trilhaSalva.usuarioId, usuarioId), eq(trilhaSalva.id, id)));
}
