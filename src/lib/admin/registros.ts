import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../db/schema";

type Banco = NodePgDatabase<typeof schema>;
const { propostaPalestra, submissaoCall4papers, statusProposta } = schema;

export const FONTES = {
  propostas: { rotulo: "Propostas do Spotlight", descricao: "Temas e palestras sugeridos para os eventos remotos." },
  submissoes: { rotulo: "Submissões do Call4Papers", descricao: "Trabalhos enviados para a chamada de trabalhos." },
} as const;
export type Fonte = keyof typeof FONTES;
export const ehFonte = (v: unknown): v is Fonte => typeof v === "string" && Object.hasOwn(FONTES, v);

export type Status = (typeof statusProposta.enumValues)[number];
export const STATUS = statusProposta.enumValues;
export const ROTULOS_DE_STATUS: Record<Status, string> = {
  enviada: "Enviada",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  recusada: "Recusada",
};
export const ehStatus = (v: unknown): v is Status => typeof v === "string" && (STATUS as readonly string[]).includes(v);

export const POR_PAGINA = 25;

const tabelaDe = (fonte: Fonte) => (fonte === "propostas" ? propostaPalestra : submissaoCall4papers);

export async function contarPorStatus(db: Banco, fonte: Fonte) {
  const t = tabelaDe(fonte);
  const linhas = await db.select({ status: t.status, n: count() }).from(t).groupBy(t.status);
  const porStatus = Object.fromEntries(STATUS.map((s) => [s, 0])) as Record<Status, number>;
  for (const l of linhas) porStatus[l.status] = l.n;
  return { porStatus, total: STATUS.reduce((soma, s) => soma + porStatus[s], 0) };
}

const escaparBusca = (texto: string) => texto.replace(/[\\%_]/g, (c) => `\\${c}`);

export type Filtro = { status?: Status; busca?: string; pagina?: number };

/** Página de registros, do mais novo para o mais antigo. */
export async function listar(db: Banco, fonte: Fonte, { status, busca, pagina = 1 }: Filtro) {
  const t = tabelaDe(fonte);
  const termo = busca?.trim().slice(0, 100);
  const padrao = termo ? `%${escaparBusca(termo)}%` : null;
  const onde = and(
    status ? eq(t.status, status) : undefined,
    padrao ? or(ilike(t.nome, padrao), ilike(t.email, padrao), ilike(t.titulo, padrao)) : undefined,
  );
  const [{ total }] = await db.select({ total: count() }).from(t).where(onde);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const atual = Math.min(Math.max(1, Math.floor(pagina) || 1), paginas);
  const itens = await db
    .select({ id: t.id, criadoEm: t.criadoEm, nome: t.nome, email: t.email, titulo: t.titulo, status: t.status })
    .from(t)
    .where(onde)
    .orderBy(desc(t.criadoEm))
    .limit(POR_PAGINA)
    .offset((atual - 1) * POR_PAGINA);
  return { itens, total, pagina: atual, paginas };
}

export type Detalhe = {
  id: string;
  criadoEm: Date;
  status: Status;
  titulo: string;
  nome: string;
  email: string;
  /** Pares rótulo/valor para mostrar (texto puro). */
  campos: [string, string][];
  /** O texto principal (resumo ou texto enviado). */
  texto: string | null;
  /** Link do documento, se a pessoa enviou um link. */
  link: string | null;
};

const sim = (b: boolean) => (b ? "Sim" : "Não");

export async function buscar(db: Banco, fonte: Fonte, id: string): Promise<Detalhe | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (fonte === "propostas") {
    const [p] = await db.select().from(propostaPalestra).where(eq(propostaPalestra.id, id));
    if (!p) return null;
    return {
      id: p.id, criadoEm: p.criadoEm, status: p.status, titulo: p.titulo, nome: p.nome, email: p.email,
      campos: [
        ["LinkedIn", p.linkedinUrl ?? "-"], ["Cidade e UF", p.cidadeUf ?? "-"], ["Maior de 18 anos", sim(p.maiorDeIdade)],
        ["Nível", p.nivel], ["Tipo", p.tipo], ["Área", p.area], ["Formato", p.formato ?? "-"], ["Disponibilidade", p.disponibilidade ?? "-"],
      ],
      texto: p.resumo, link: null,
    };
  }
  const [s] = await db.select().from(submissaoCall4papers).where(eq(submissaoCall4papers.id, id));
  if (!s) return null;
  return {
    id: s.id, criadoEm: s.criadoEm, status: s.status, titulo: s.titulo, nome: s.nome, email: s.email,
    campos: [
      ["Chamada", s.chamada], ["Telefone", s.telefone ?? "-"], ["LinkedIn", s.linkedinUrl ?? "-"], ["GitHub", s.githubUrl ?? "-"],
      ["Maior de 18 anos", sim(s.maiorDeIdade)],
    ],
    texto: s.texto, link: s.textoUrl,
  };
}

/** Muda o status. Devolve false se o registro não existe. */
export async function atualizarStatus(db: Banco, fonte: Fonte, id: string, status: Status) {
  const t = tabelaDe(fonte);
  const alterados = await db.update(t).set({ status }).where(eq(t.id, id)).returning({ id: t.id });
  return alterados.length > 0;
}

/** Neutraliza células que o Excel e o Planilhas executariam como fórmula (=, +, -, @). */
function celula(valor: unknown) {
  let texto = valor === null || valor === undefined ? "" : valor instanceof Date ? valor.toISOString() : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

/** Tudo da fonte em CSV (com BOM para o Excel abrir com acentos). */
export async function exportarCsv(db: Banco, fonte: Fonte) {
  const t = tabelaDe(fonte);
  const linhas = await db.select().from(t).orderBy(t.criadoEm);
  const cabecalho = ["Data", "Status", "Nome", "E-mail", "Título", "Texto", "Link"];
  const corpo = linhas.map((l) => {
    const texto = "resumo" in l ? l.resumo : l.texto;
    const link = "textoUrl" in l ? l.textoUrl : null;
    return [l.criadoEm, ROTULOS_DE_STATUS[l.status], l.nome, l.email, l.titulo, texto, link].map(celula).join(",");
  });
  return `\uFEFF${[cabecalho.map(celula).join(","), ...corpo].join("\r\n")}\r\n`;
}
