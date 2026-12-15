import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";

type Banco = NodePgDatabase<typeof schema>;

const { adminUsuario, consentimento, statusProposta, submissaoCall4papers: tabela } = schema;

export type StatusDaSubmissao = (typeof statusProposta.enumValues)[number];

export const ROTULOS_DE_STATUS: Record<StatusDaSubmissao, string> = {
  enviada: "Enviada",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  recusada: "Recusada",
};

export const STATUS = statusProposta.enumValues;

export const POR_PAGINA = 25;

export const ehStatus = (valor: unknown): valor is StatusDaSubmissao =>
  typeof valor === "string" && (STATUS as readonly string[]).includes(valor);

/** Quantas submissões há em cada status, e o total. */
export async function contarPorStatus(db: Banco) {
  const linhas = await db.select({ status: tabela.status, n: count() }).from(tabela).groupBy(tabela.status);
  const porStatus = Object.fromEntries(STATUS.map((s) => [s, 0])) as Record<StatusDaSubmissao, number>;
  for (const l of linhas) porStatus[l.status] = l.n;
  return { porStatus, total: STATUS.reduce((soma, s) => soma + porStatus[s], 0) };
}

const escaparBusca = (texto: string) => texto.replace(/[\\%_]/g, (c) => `\\${c}`);

export type FiltroDaLista = { status?: StatusDaSubmissao; busca?: string; pagina?: number };

/** Página de submissões, da mais nova para a mais antiga. */
export async function listarSubmissoes(db: Banco, { status, busca, pagina = 1 }: FiltroDaLista) {
  const termo = busca?.trim().slice(0, 100);
  const padrao = termo ? `%${escaparBusca(termo)}%` : null;
  const onde = and(
    status ? eq(tabela.status, status) : undefined,
    padrao
      ? or(ilike(tabela.nome, padrao), ilike(tabela.email, padrao), ilike(tabela.titulo, padrao))
      : undefined,
  );

  const [{ total }] = await db.select({ total: count() }).from(tabela).where(onde);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const atual = Math.min(Math.max(1, Math.floor(pagina) || 1), paginas);

  const itens = await db
    .select({
      id: tabela.id,
      criadoEm: tabela.criadoEm,
      chamada: tabela.chamada,
      nome: tabela.nome,
      email: tabela.email,
      titulo: tabela.titulo,
      status: tabela.status,
      veioLink: sql<boolean>`${tabela.textoUrl} is not null`,
    })
    .from(tabela)
    .where(onde)
    .orderBy(desc(tabela.criadoEm))
    .limit(POR_PAGINA)
    .offset((atual - 1) * POR_PAGINA);

  return { itens, total, pagina: atual, paginas };
}

/** Uma submissão completa, com as duas autorizações e quem mexeu no status por último. */
export async function buscarSubmissao(db: Banco, id: string) {
  const [submissao] = await db
    .select({
      s: tabela,
      atualizadoPor: adminUsuario.email,
    })
    .from(tabela)
    .leftJoin(adminUsuario, eq(adminUsuario.id, tabela.statusAtualizadoPor))
    .where(eq(tabela.id, id));
  if (!submissao) return null;

  const autorizacoes = await db
    .select({
      id: consentimento.id,
      finalidade: consentimento.finalidade,
      versaoDoTexto: consentimento.versaoDoTexto,
      concedidoEm: consentimento.concedidoEm,
      revogadoEm: consentimento.revogadoEm,
    })
    .from(consentimento)
    .where(
      or(eq(consentimento.id, submissao.s.consentimentoDadosId), eq(consentimento.id, submissao.s.consentimentoTextoId)),
    );

  return { ...submissao.s, atualizadoPor: submissao.atualizadoPor, autorizacoes };
}

/** Muda o status e registra quem mudou e quando. Devolve false se a submissão não existe. */
export async function atualizarStatus(db: Banco, id: string, status: StatusDaSubmissao, usuarioId: string) {
  const alteradas = await db
    .update(tabela)
    .set({ status, statusAtualizadoEm: sql`now()`, statusAtualizadoPor: usuarioId })
    .where(eq(tabela.id, id))
    .returning({ id: tabela.id });
  return alteradas.length > 0;
}

/** Todas as submissões (para exportar), da mais antiga para a mais nova. */
export function todasParaExportar(db: Banco) {
  return db.select().from(tabela).orderBy(tabela.criadoEm);
}

// --- CSV ---------------------------------------------------------------------------------

/** Neutraliza células que o Excel/Planilhas executariam como fórmula (=, +, -, @). */
function celula(valor: unknown) {
  let texto = valor === null || valor === undefined ? "" : valor instanceof Date ? valor.toISOString() : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

export function gerarCsv(linhas: Awaited<ReturnType<typeof todasParaExportar>>) {
  const cabecalho = [
    "Data",
    "Chamada",
    "Status",
    "Nome",
    "E-mail",
    "Telefone",
    "LinkedIn",
    "GitHub",
    "Título",
    "Resumo",
    "Link do documento",
  ];
  const corpo = linhas.map((l) =>
    [
      l.criadoEm,
      l.chamada,
      ROTULOS_DE_STATUS[l.status],
      l.nome,
      l.email,
      l.telefone,
      l.linkedinUrl,
      l.githubUrl,
      l.titulo,
      l.texto,
      l.textoUrl,
    ]
      .map(celula)
      .join(","),
  );
  // BOM para o Excel abrir com acentos; CRLF entre linhas
  return `\uFEFF${[cabecalho.map(celula).join(","), ...corpo].join("\r\n")}\r\n`;
}
