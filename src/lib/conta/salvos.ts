import { and, count, desc, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";
import { esquemaDeTrilha, type Trilha } from "../trilhas/trilha";
import type { Vaga } from "../vagas/tratar";
import { lerProgresso, linkDeRepositorio, migrarProgresso, nivelDaTrilha, type Progresso } from "./progresso";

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
  { vagaId, area, trilha, nivel }: { vagaId: number | null; area: string; trilha: Trilha; nivel?: string },
): Promise<{ id: string } | { erro: "limite" }> {
  return db.transaction(async (tx) => {
    const [{ total }] = await tx.select({ total: count() }).from(trilhaSalva).where(eq(trilhaSalva.usuarioId, usuarioId));
    if (total >= MAXIMO_DE_TRILHAS) return { erro: "limite" as const };
    const [criada] = await tx
      .insert(trilhaSalva)
      .values({ usuarioId, vagaId, area, titulo: trilha.titulo, conteudo: nivel ? { ...trilha, nivel } : trilha })
      .returning({ id: trilhaSalva.id });
    return { id: criada.id };
  });
}

export const etapasConcluidas = (conteudo: unknown) => lerProgresso(conteudo).concluidas;

/**
 * Altera o conteúdo de uma trilha da própria pessoa, com a linha travada (duas marcações ao mesmo tempo
 * não se apagam). `mudar` devolve o novo conteúdo, ou null para não fazer nada.
 */
async function alterarTrilha(
  db: Banco,
  usuarioId: string,
  id: string,
  mudar: (conteudo: Record<string, unknown>, progresso: Progresso) => Record<string, unknown> | null,
) {
  return db.transaction(async (tx) => {
    const daPessoa = and(eq(trilhaSalva.usuarioId, usuarioId), eq(trilhaSalva.id, id));
    const [linha] = await tx.select().from(trilhaSalva).where(daPessoa).for("update");
    if (!linha) return null;
    const atual = linha.conteudo as Record<string, unknown>;
    const novo = mudar(atual, lerProgresso(atual));
    if (!novo) return null;
    await tx
      .update(trilhaSalva)
      .set({ conteudo: novo, titulo: typeof novo.titulo === "string" ? novo.titulo : linha.titulo })
      .where(daPessoa);
    return lerProgresso(novo);
  });
}

const etapasDe = (conteudo: Record<string, unknown>) =>
  (Array.isArray(conteudo.etapas) ? conteudo.etapas : []) as { topicos?: unknown[] }[];
const alternar = <T>(lista: T[], item: T, marcado: boolean) =>
  marcado ? [...new Set([...lista, item])] : lista.filter((x) => x !== item);

export async function marcarEtapa(db: Banco, usuarioId: string, id: string, indice: number, feita: boolean) {
  const p = await alterarTrilha(db, usuarioId, id, (c, atual) =>
    Number.isInteger(indice) && indice >= 0 && indice < etapasDe(c).length
      ? { ...c, concluidas: alternar(atual.concluidas, indice, feita).sort((a, b) => a - b) }
      : null,
  );
  return p?.concluidas ?? null;
}

export async function marcarTopico(db: Banco, usuarioId: string, id: string, etapa: number, topico: number, feito: boolean) {
  const p = await alterarTrilha(db, usuarioId, id, (c, atual) => {
    const existe = Number.isInteger(etapa) && Number.isInteger(topico) && topico >= 0 && topico < (etapasDe(c)[etapa]?.topicos?.length ?? 0);
    return existe ? { ...c, topicosFeitos: alternar(atual.topicos, `${etapa}-${topico}`, feito) } : null;
  });
  return p?.topicos ?? null;
}

/** Guarda (ou, com texto vazio, apaga) o link do repositório do projeto de uma etapa. */
export async function salvarRepositorio(db: Banco, usuarioId: string, id: string, etapa: number, valor: string) {
  const link = valor.trim() === "" ? "" : linkDeRepositorio(valor);
  if (link === null) return "link" as const;
  const p = await alterarTrilha(db, usuarioId, id, (c, atual) => {
    if (!Number.isInteger(etapa) || etapa < 0 || etapa >= etapasDe(c).length) return null;
    const repositorios = { ...atual.repositorios };
    if (link) repositorios[etapa] = link;
    else delete repositorios[etapa];
    return { ...c, repositorios };
  });
  return p ? p.repositorios : null;
}

/** Tira do portfólio um projeto de uma versão anterior da trilha (o link guardado em "outrosRepositorios"). */
export async function removerOutroRepositorio(db: Banco, usuarioId: string, id: string, link: string) {
  const p = await alterarTrilha(db, usuarioId, id, (c, atual) => ({
    ...c,
    outrosRepositorios: atual.outrosRepositorios.filter((l) => l !== link),
  }));
  return p ? p.outrosRepositorios : null;
}

/** Troca a cópia pela versão publicada, levando o progresso. */
export async function atualizarTrilha(db: Banco, usuarioId: string, id: string, publicada: Trilha) {
  return alterarTrilha(db, usuarioId, id, (c, atual) => {
    const antiga = esquemaDeTrilha.safeParse(c);
    if (!antiga.success) return null;
    const p = migrarProgresso(antiga.data, atual, publicada);
    return {
      ...publicada,
      nivel: nivelDaTrilha(c),
      concluidas: p.concluidas,
      topicosFeitos: p.topicos,
      repositorios: p.repositorios,
      outrosRepositorios: p.outrosRepositorios,
    };
  });
}

export async function excluirTrilha(db: Banco, usuarioId: string, id: string) {
  await db.delete(trilhaSalva).where(and(eq(trilhaSalva.usuarioId, usuarioId), eq(trilhaSalva.id, id)));
}
