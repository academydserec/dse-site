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

export async function excluirTrilha(db: Banco, usuarioId: string, id: string) {
  await db.delete(trilhaSalva).where(and(eq(trilhaSalva.usuarioId, usuarioId), eq(trilhaSalva.id, id)));
}
