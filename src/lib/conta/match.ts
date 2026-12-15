import { STACKS_CONHECIDAS, type Nivel } from "../vagas/tratar";

/** Níveis que a pessoa pode escolher no perfil (sem "Não informado", que só existe nas vagas). */
export const NIVEIS_DO_PERFIL = ["Estágio", "Júnior", "Pleno", "Sênior"] as const;
export type NivelDoPerfil = (typeof NIVEIS_DO_PERFIL)[number];

export type PerfilProfissional = { nivel: string | null; stacks: string[] };
export type VagaParaMatch = { nivel: Nivel | string; stack: string[] };

export type Match = {
  /** 0 a 100, ou null se não dá para calcular (perfil vazio). */
  percentual: number | null;
  /** Ferramentas da vaga que a pessoa tem. */
  tem: string[];
  /** Ferramentas da vaga que a pessoa ainda não tem. */
  faltam: string[];
  nivel: "igual" | "acima" | "abaixo" | "desconhecido";
};

const POSICAO: Record<string, number> = { Estágio: 0, Júnior: 1, Pleno: 2, Sênior: 3 };

/** Quanto o nível da pessoa serve para o da vaga: sobrar nível pesa menos do que faltar. */
function pontosDoNivel(pessoa: string | null, vaga: string): { pontos: number | null; relacao: Match["nivel"] } {
  const p = pessoa ? POSICAO[pessoa] : undefined;
  const v = POSICAO[vaga];
  if (p === undefined) return { pontos: null, relacao: "desconhecido" };
  if (v === undefined) return { pontos: 0.7, relacao: "desconhecido" }; // vaga sem nível informado
  if (p === v) return { pontos: 1, relacao: "igual" };
  const distancia = Math.abs(p - v);
  if (p > v) return { pontos: distancia === 1 ? 0.8 : 0.5, relacao: "acima" };
  return { pontos: distancia === 1 ? 0.5 : 0.15, relacao: "abaixo" };
}

/**
 * Match entre o perfil e a vaga: 70% pelas ferramentas da vaga que a pessoa conhece e 30% pelo nível.
 * Se a vaga não cita ferramentas (ou a pessoa não escolheu nenhuma), vale só a parte que dá para medir.
 */
export function calcularMatch(perfil: PerfilProfissional, vaga: VagaParaMatch): Match {
  const minhas = new Set(perfil.stacks);
  const tem = vaga.stack.filter((s) => minhas.has(s));
  const faltam = vaga.stack.filter((s) => !minhas.has(s));
  const { pontos: nivel, relacao } = pontosDoNivel(perfil.nivel, String(vaga.nivel));

  const ferramentas = vaga.stack.length > 0 && perfil.stacks.length > 0 ? tem.length / vaga.stack.length : null;
  // Perfil sem ferramentas, mas com vaga que cita: a parte de ferramentas conta como zero
  const ferramentasOuZero = vaga.stack.length > 0 && perfil.stacks.length === 0 && perfil.nivel ? 0 : ferramentas;

  const partes: [number, number][] = [];
  if (ferramentasOuZero !== null) partes.push([ferramentasOuZero, 0.7]);
  if (nivel !== null) partes.push([nivel, 0.3]);
  if (partes.length === 0) return { percentual: null, tem, faltam, nivel: relacao };

  const peso = partes.reduce((soma, [, p]) => soma + p, 0);
  const total = partes.reduce((soma, [valor, p]) => soma + valor * p, 0) / peso;
  return { percentual: Math.round(total * 100), tem, faltam, nivel: relacao };
}

export function classeDoMatch(percentual: number) {
  if (percentual >= 75) return "Match alto";
  if (percentual >= 50) return "Match médio";
  return "Match baixo";
}

/** Valida o que a pessoa escolheu no perfil: só níveis e ferramentas conhecidos, sem repetição. */
export function lerPerfilProfissional(nivel: unknown, stacks: unknown[]): PerfilProfissional | null {
  const n = typeof nivel === "string" && nivel !== "" ? nivel : null;
  if (n !== null && !(NIVEIS_DO_PERFIL as readonly string[]).includes(n)) return null;
  const lista = stacks.filter((s): s is string => typeof s === "string");
  if (lista.some((s) => !STACKS_CONHECIDAS.includes(s))) return null;
  return { nivel: n, stacks: [...new Set(lista)] };
}
