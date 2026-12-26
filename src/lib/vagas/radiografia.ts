import { ferramentasNoTexto } from "./tratar";

/** Competências (além das ferramentas) que as descrições das vagas costumam pedir. Cada uma vale uma vez por vaga. */
export const COMPETENCIAS: [string, RegExp][] = [
  ["Estatística", /estat[ií]stic|probabilidade|infer[êe]ncia|statistic/i],
  ["Testes A/B e experimentação", /teste[s]? a\/?b|a\/b test|experimenta[cç][aã]o|experiment design/i],
  ["Machine Learning", /machine learning|aprendizado de m[aá]quina|modelos? preditiv|\bml\b/i],
  ["Deep Learning", /deep learning|redes? neura|pytorch|tensorflow|keras/i],
  ["IA generativa e LLMs", /\bllms?\b|ia generativa|generative ai|genai|large language|\brag\b|prompt engineering/i],
  ["Séries temporais e previsão", /s[ée]ries? temporais|time series|forecast|previs[aã]o de demanda/i],
  ["ETL/ELT e pipelines de dados", /\betl\b|\belt\b|pipelines? de dados|data pipelines?|ingest[aã]o/i],
  ["Modelagem de dados e data warehouse", /modelagem (de dados|dimensional)|data warehouse|\bdw\b|star schema|data ?mart|data lake/i],
  ["Qualidade e governança de dados", /qualidade de dados|data quality|governan[cç]a|data governance|\blgpd\b|cat[aá]logo de dados/i],
  ["Streaming e tempo real", /streaming|tempo real|real[- ]time|\bkafka\b|event[- ]driven/i],
  ["Visualização e dashboards", /dashboards?|visualiza[cç][aã]o|storytelling|\bbi\b|business intelligence|relat[oó]rios gerenciais/i],
  ["Cloud", /\bcloud\b|nuvem|\baws\b|\bazure\b|\bgcp\b|google cloud/i],
  ["CI/CD e DevOps", /ci\/cd|devops|\bmlops\b|integra[cç][aã]o cont[ií]nua|github actions|jenkins|terraform/i],
  ["Git e versionamento", /\bgit\b|github|gitlab|versionamento/i],
  ["APIs e integração", /\bapis?\b|rest(ful)?\b|integra[cç][oõ]es/i],
  ["Otimização de consultas e performance", /otimiza[cç][aã]o de (queries|consultas)|performance|tuning|particionamento/i],
  ["Comunicação com o negócio", /stakeholders?|comunica[cç][aã]o|[aá]reas? de neg[oó]cio|neg[oó]cio|apresentar resultados/i],
  ["Inglês", /ingl[eê]s|english/i],
  ["Liderança e mentoria", /lideran[cç]a|mentoria|liderar|gest[aã]o de equipes?|\bmentor/i],
];

export type Radiografia = {
  /** Quantas vagas entraram na conta. */
  vagas: number;
  /** De onde vieram: do próprio nível, da área toda (poucas no nível) ou de todas as vagas de dados (poucas na área). */
  escopo: "nível" | "área" | "geral";
  ferramentas: [string, number][];
  competencias: [string, number][];
};

export const MINIMO_DE_VAGAS_PARA_CONTAR = 8;

const contar = (textos: string[], itens: [string, (t: string) => boolean][], quantos: number) =>
  itens
    .map(([nome, tem]): [string, number] => [nome, textos.filter(tem).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, quantos);

/**
 * Conta, nos textos de vagas (título e descrição), quantas pedem cada ferramenta e cada competência.
 * O resultado só tem nomes da nossa lista e números: nada do texto das vagas sai daqui.
 */
export function radiografar(textos: string[], escopo: Radiografia["escopo"], topo = { ferramentas: 10, competencias: 8 }): Radiografia {
  const ferramentas = contar(
    textos,
    [...new Set(textos.flatMap(ferramentasNoTexto))].map((f): [string, (t: string) => boolean] => [f, (t) => ferramentasNoTexto(t).includes(f)]),
    topo.ferramentas,
  );
  const competencias = contar(
    textos,
    COMPETENCIAS.map(([nome, regra]): [string, (t: string) => boolean] => [nome, (t) => regra.test(t)]),
    topo.competencias,
  );
  return { vagas: textos.length, escopo, ferramentas, competencias };
}

/** Escolhe o melhor grupo de vagas com amostra suficiente: o nível, senão a área, senão todas. */
export function escolherGrupo<T>(doNivel: T[], daArea: T[], todas: T[]): { grupo: T[]; escopo: Radiografia["escopo"] } {
  if (doNivel.length >= MINIMO_DE_VAGAS_PARA_CONTAR) return { grupo: doNivel, escopo: "nível" };
  if (daArea.length >= MINIMO_DE_VAGAS_PARA_CONTAR) return { grupo: daArea, escopo: "área" };
  return { grupo: todas, escopo: "geral" };
}
