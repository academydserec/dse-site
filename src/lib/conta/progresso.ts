import { NIVEIS_DE_TRILHA } from "../trilhas/opcoes";
import type { Trilha } from "../trilhas/trilha";
import { ferramentasConhecidas } from "../vagas/tratar";

export type NivelDaTrilha = keyof typeof NIVEIS_DE_TRILHA;

/** O que a pessoa já fez numa trilha que segue. Fica guardado junto da cópia da trilha. */
export type Progresso = {
  concluidas: number[];
  /** Tópicos marcados, como "etapa-tópico" (ex.: "0-2"). */
  topicos: string[];
  /** Link do repositório do projeto de cada etapa, pelo número da etapa. */
  repositorios: Record<string, string>;
  /** Repositórios de etapas que saíram numa atualização da trilha: continuam no portfólio. */
  outrosRepositorios: string[];
};

/** Só repositórios https do GitHub ou do GitLab (dono/projeto). */
export function linkDeRepositorio(valor: string): string | null {
  const texto = valor.trim();
  if (texto.length > 200) return null;
  const url = URL.parse(/^https?:\/\//i.test(texto) ? texto.replace(/^http:/i, "https:") : `https://${texto}`);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (url.hostname !== "github.com" && url.hostname !== "gitlab.com") return null;
  if (!/^\/[\w.-]+\/[\w.-]+(\/[\w./-]*)?$/.test(url.pathname)) return null;
  return `https://${url.hostname}${url.pathname}`;
}

/** Lê o progresso guardado, descartando o que não bate com as etapas e os tópicos da trilha. */
export function lerProgresso(conteudo: unknown): Progresso {
  const c = (conteudo ?? {}) as Record<string, unknown>;
  const etapas = Array.isArray(c.etapas) ? (c.etapas as { topicos?: unknown[] }[]) : [];
  const existe = (i: number) => Number.isInteger(i) && i >= 0 && i < etapas.length;
  const concluidas = Array.isArray(c.concluidas) ? c.concluidas.filter((i): i is number => typeof i === "number" && existe(i)) : [];
  const topicos = Array.isArray(c.topicosFeitos)
    ? c.topicosFeitos.filter((k): k is string => {
        const m = typeof k === "string" ? /^(\d+)-(\d+)$/.exec(k) : null;
        return Boolean(m) && existe(Number(m![1])) && Number(m![2]) < (etapas[Number(m![1])].topicos?.length ?? 0);
      })
    : [];
  const repositorios: Record<string, string> = {};
  for (const [i, v] of Object.entries((c.repositorios ?? {}) as Record<string, unknown>)) {
    const link = typeof v === "string" ? linkDeRepositorio(v) : null;
    if (link && existe(Number(i))) repositorios[i] = link;
  }
  const outrosRepositorios = Array.isArray(c.outrosRepositorios)
    ? c.outrosRepositorios.flatMap((v) => (typeof v === "string" && linkDeRepositorio(v) ? [linkDeRepositorio(v)!] : []))
    : [];
  return {
    concluidas: [...new Set(concluidas)].sort((a, b) => a - b),
    topicos: [...new Set(topicos)].sort(),
    repositorios,
    outrosRepositorios: [...new Set(outrosRepositorios)],
  };
}

/** Quanto da trilha foi feito (0 a 100): etapa concluída vale 1; senão, a fração dos tópicos marcados. */
export function percentualDaTrilha(etapas: { topicos?: string[] }[], p: Pick<Progresso, "concluidas" | "topicos">) {
  if (etapas.length === 0) return 0;
  const soma = etapas.reduce((total, etapa, i) => {
    if (p.concluidas.includes(i)) return total + 1;
    const n = etapa.topicos?.length ?? 0;
    return total + (n ? p.topicos.filter((k) => k.startsWith(`${i}-`)).length / n : 0);
  }, 0);
  return Math.round((soma / etapas.length) * 100);
}

const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const palavras = (etapa: Trilha["etapas"][number]) =>
  new Set(normalizar([etapa.titulo, ...etapa.ferramentas].join(" ")).split(/[^a-z0-9]+/).filter((x) => x.length > 2));

/** Para cada etapa nova, a etapa antiga equivalente, ou -1. Cada antiga vale uma vez. */
function correspondencias(antiga: Trilha, nova: Trilha) {
  const usadas = new Set<number>();
  // Primeiro os títulos iguais, para uma etapa só parecida não tomar o lugar da idêntica
  const pares = nova.etapas.map((etapa) => {
    const j = antiga.etapas.findIndex((v, n) => !usadas.has(n) && normalizar(v.titulo) === normalizar(etapa.titulo));
    if (j >= 0) usadas.add(j);
    return j;
  });
  // Depois, para as que sobraram, a mais parecida no título e nas ferramentas
  return pares.map((par, i) => {
    if (par >= 0) return par;
    const minhas = palavras(nova.etapas[i]);
    let melhor = -1;
    let nota = 0.5; // abaixo disso não é a mesma etapa
    antiga.etapas.forEach((velha, j) => {
      if (usadas.has(j)) return;
      const delas = palavras(velha);
      const semelhanca = [...minhas].filter((x) => delas.has(x)).length / new Set([...minhas, ...delas]).size;
      if (semelhanca >= nota) {
        melhor = j;
        nota = semelhanca;
      }
    });
    if (melhor >= 0) usadas.add(melhor);
    return melhor;
  });
}

/** Leva o progresso para a versão nova da trilha, sem perder os repositórios já registrados. */
export function migrarProgresso(antiga: Trilha, p: Progresso, nova: Trilha): Progresso {
  const pares = correspondencias(antiga, nova);
  const topicosFeitos = new Set(
    p.topicos.map((k) => {
      const [e, t] = k.split("-").map(Number);
      return normalizar(antiga.etapas[e]?.topicos?.[t] ?? "");
    }),
  );
  const repositorios: Record<string, string> = {};
  const levados = new Set<number>();
  pares.forEach((j, i) => {
    if (j >= 0 && p.repositorios[j]) {
      repositorios[i] = p.repositorios[j];
      levados.add(j);
    }
  });
  const sobraram = Object.entries(p.repositorios).filter(([j]) => !levados.has(Number(j))).map(([, v]) => v);
  return {
    concluidas: pares.flatMap((j, i) => (j >= 0 && p.concluidas.includes(j) ? [i] : [])),
    topicos: nova.etapas.flatMap((etapa, i) =>
      (etapa.topicos ?? []).flatMap((texto, t) => (topicosFeitos.has(normalizar(texto)) ? [`${i}-${t}`] : [])),
    ),
    repositorios,
    outrosRepositorios: [...new Set([...p.outrosRepositorios, ...sobraram])],
  };
}

/** A versão publicada é diferente da que a pessoa segue? */
export function temVersaoNova(minha: Trilha, publicada: Trilha) {
  const resumo = (t: Trilha) => JSON.stringify(t.etapas.map((e) => [e.titulo, e.objetivos, e.topicos ?? [], e.porque ?? ""]));
  return resumo(minha) !== resumo(publicada);
}

/** Ferramentas da etapa que as vagas conhecem e que ainda não estão no perfil. */
export function ferramentasParaOPerfil(ferramentas: string[], noPerfil: string[]) {
  return ferramentasConhecidas(ferramentas).filter((f) => !noPerfil.includes(f));
}

/** O nível da trilha seguida: o que foi guardado ou, nas antigas, o que o título diz. */
export function nivelDaTrilha(conteudo: unknown): NivelDaTrilha {
  const c = conteudo as { nivel?: unknown; titulo?: unknown } | null;
  if (typeof c?.nivel === "string" && Object.hasOwn(NIVEIS_DE_TRILHA, c.nivel)) return c.nivel as NivelDaTrilha;
  const titulo = typeof c?.titulo === "string" ? c.titulo : "";
  return /s[eê]nior/i.test(titulo) ? "senior" : /pleno/i.test(titulo) ? "pleno" : "junior";
}

export type ProjetoDoPortfolio = { nome: string; link: string; ferramentas: string[]; trilha: string };

/** Os projetos que a pessoa registrou nas trilhas, com as ferramentas que cada um usa (como as vagas as chamam). */
export function projetosDoPortfolio(trilhas: { conteudo: unknown }[]): ProjetoDoPortfolio[] {
  return trilhas.flatMap(({ conteudo }) => {
    const c = conteudo as { titulo?: string; etapas?: { projeto?: { nome?: string }; ferramentas?: string[] }[] };
    const p = lerProgresso(conteudo);
    return Object.entries(p.repositorios).map(([i, link]) => {
      const etapa = c.etapas?.[Number(i)];
      return {
        nome: etapa?.projeto?.nome ?? "Projeto",
        link,
        ferramentas: ferramentasConhecidas(etapa?.ferramentas ?? []),
        trilha: c.titulo ?? "Trilha",
      };
    });
  });
}

/** Dos projetos do portfólio, os que usam alguma das ferramentas que a vaga pede (com as que têm em comum). */
export function projetosParaVaga(portfolio: ProjetoDoPortfolio[], stackDaVaga: string[]) {
  return portfolio
    .map((p) => ({ ...p, emComum: p.ferramentas.filter((f) => stackDaVaga.includes(f)) }))
    .filter((p) => p.emComum.length > 0)
    .sort((a, b) => b.emComum.length - a.emComum.length);
}

/** A etapa que ensina a ferramenta (a primeira que a cita), ou -1. */
export function etapaQueEnsina(trilha: Pick<Trilha, "etapas">, ferramenta: string) {
  return trilha.etapas.findIndex((e) => ferramentasConhecidas(e.ferramentas).includes(ferramenta));
}
