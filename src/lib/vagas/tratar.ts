import { z } from "zod";

export type Nivel = "Estágio" | "Júnior" | "Pleno" | "Sênior" | "Não informado";

export type Vaga = {
  id: number;
  titulo: string;
  empresa: string;
  local: string;
  nivel: Nivel;
  stack: string[];
  /** Endereço da vaga na Gupy: a candidatura acontece lá. */
  url: string;
  publicadaEm: string | null;
};

/** O que usamos de cada vaga recebida; todo o resto é descartado (inclusive a descrição, após extrair a stack). */
const esquemaDeVaga = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullish(),
  careerPageName: z.string().nullish(),
  workplaceType: z.string().nullish(),
  city: z.string().nullish(),
  state: z.string().nullish(),
  jobUrl: z.string(),
  publishedDate: z.string().nullish(),
  applicationDeadline: z.string().nullish(),
});

/** Sem caracteres de controle nem espaços repetidos, e com tamanho máximo. */
export function limparTexto(valor: string, maximo: number) {
  return valor
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maximo);
}

/** Só aceita links https da própria Gupy (a candidatura precisa acontecer lá), sem usuário e senha. */
export function linkDaGupy(valor: string): string | null {
  const url = URL.parse(valor);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;
  if (url.hostname !== "gupy.io" && !url.hostname.endsWith(".gupy.io")) return null;
  return url.href;
}

const DADOS = /\b(dados|data|analytics|bi|business intelligence|machine learning|ml|ia|intelig[eê]ncia artificial|estat[ií]stic[oa]|cientista)\b/i;
const FORA_DO_ESCOPO =
  /prote[cç][aã]o de dados|privacidade|\bdpo\b|\blgpd\b|data ?center|digitador|entrada de dados|cadastro de dados|coleta de dados|dados cadastrais/i;

/** A vaga é da área de dados (e não, por exemplo, proteção de dados ou digitação)? */
export function ehDeDados(titulo: string) {
  return DADOS.test(titulo) && !FORA_DO_ESCOPO.test(titulo);
}

export function nivelDaVaga(titulo: string): Nivel {
  if (/est[aá]gi/i.test(titulo)) return "Estágio";
  if (/s[eê]nior|\bsr\b|especialista|\biii\b|\biv\b/i.test(titulo)) return "Sênior";
  if (/\bpleno\b|\bpl\b|\bii\b/i.test(titulo)) return "Pleno";
  if (/j[uú]nior|\bjr\b|\bi\b\s*$/i.test(titulo)) return "Júnior";
  return "Não informado";
}

const FERRAMENTAS: [string, RegExp][] = [
  ["SQL", /\bsql\b/i],
  ["Python", /\bpython\b/i],
  ["Power BI", /\bpower ?bi\b/i],
  ["Tableau", /\btableau\b/i],
  ["Looker", /\blooker\b/i],
  ["Airflow", /\bairflow\b/i],
  ["Spark", /\b(py)?spark\b/i],
  ["dbt", /\bdbt\b/i],
  ["Databricks", /\bdatabricks\b/i],
  ["Snowflake", /\bsnowflake\b/i],
  ["BigQuery", /\bbigquery\b/i],
  ["Kafka", /\bkafka\b/i],
  ["AWS", /\baws\b/i],
  ["Azure", /\bazure\b/i],
  ["GCP", /\b(gcp|google cloud)\b/i],
  ["Docker", /\bdocker\b/i],
  ["Excel", /\bexcel\b/i],
  ["R", /(?<![\w.])R(?![\w.+#])\b(?= ?(,|;|e |ou |\/|\)|$))/],
  ["Machine Learning", /\bmachine learning\b/i],
  ["MLOps", /\bmlops\b/i],
  ["ETL", /\betl\b/i],
];

/** Nomes das ferramentas que reconhecemos nas vagas; o perfil usa os mesmos, para o match comparar igual com igual. */
export const STACKS_CONHECIDAS = FERRAMENTAS.map(([nome]) => nome);

/** Até 4 ferramentas conhecidas citadas no título ou na descrição, na ordem de FERRAMENTAS. */
export function stackDaVaga(texto: string) {
  return ferramentasNoTexto(texto).slice(0, 4);
}

/** Todas as ferramentas conhecidas citadas no texto (usada para contar em quantas vagas cada uma aparece). */
export function ferramentasNoTexto(texto: string) {
  return FERRAMENTAS.filter(([, regra]) => regra.test(texto)).map(([nome]) => nome);
}

/** Bibliotecas e bancos que os roadmaps citam e que contam como uma das ferramentas que as vagas pedem. */
const APELIDOS: [string, RegExp][] = [
  ["SQL", /postgres|mysql|sqlite|mariadb|duckdb|sql server/i],
  ["Python", /pandas|numpy|pyarrow|scikit|polars|jupyter/i],
  ["Machine Learning", /scikit|tensorflow|pytorch|xgboost|lightgbm/i],
  ["MLOps", /mlflow|bentoml|kubeflow/i],
];

/** Traduz nomes soltos (ex.: "PostgreSQL", "pandas") para as ferramentas conhecidas (SQL, Python). */
export function ferramentasConhecidas(nomes: string[]) {
  const achadas = new Set<string>();
  for (const nome of nomes) {
    for (const f of ferramentasNoTexto(nome)) achadas.add(f);
    for (const [f, regra] of APELIDOS) if (regra.test(nome)) achadas.add(f);
  }
  return STACKS_CONHECIDAS.filter((s) => achadas.has(s));
}

function localDaVaga(tipo: string, cidade: string, estado: string) {
  const lugar = [cidade, estado].filter(Boolean).join("/");
  if (tipo === "remote") return "Remoto";
  if (tipo === "hybrid") return lugar ? `Híbrido, ${lugar}` : "Híbrido";
  if (tipo === "on-site") return lugar ? `Presencial, ${lugar}` : "Presencial";
  return lugar || "Local não informado";
}

/**
 * Transforma o que a Gupy devolveu em vagas confiáveis para exibir: descarta o que não tem o formato
 * esperado, o que não é da área de dados, o que já expirou, o que não aponta para a Gupy e repetições.
 */
export function tratarVagas(brutas: unknown[], agora = new Date(), maximo = 60): Vaga[] {
  const vistas = new Set<number>();
  const vagas: Vaga[] = [];

  for (const bruta of brutas) {
    const lida = esquemaDeVaga.safeParse(bruta);
    if (!lida.success) continue;
    const v = lida.data;
    const titulo = limparTexto(v.name, 140);
    const url = linkDaGupy(v.jobUrl);
    if (!titulo || !url || vistas.has(v.id) || !ehDeDados(titulo)) continue;

    const prazo = v.applicationDeadline ? Date.parse(v.applicationDeadline) : Number.NaN;
    if (!Number.isNaN(prazo) && prazo < agora.getTime()) continue;
    const publicada = v.publishedDate ? Date.parse(v.publishedDate) : Number.NaN;

    vistas.add(v.id);
    vagas.push({
      id: v.id,
      titulo,
      empresa: limparTexto(v.careerPageName ?? "", 80) || "Empresa não informada",
      local: limparTexto(localDaVaga(v.workplaceType ?? "", v.city ?? "", v.state ?? ""), 80),
      nivel: nivelDaVaga(titulo),
      stack: stackDaVaga(`${titulo}\n${v.description ?? ""}`),
      url,
      publicadaEm: Number.isNaN(publicada) ? null : new Date(publicada).toISOString(),
    });
  }

  return vagas
    .sort((a, b) => (b.publicadaEm ?? "").localeCompare(a.publicadaEm ?? ""))
    .slice(0, maximo);
}
