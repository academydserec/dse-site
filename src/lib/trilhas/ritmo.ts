import type { Trilha } from "./trilha";

type Etapa = Pick<Trilha["etapas"][number], "semanas" | "topicos" | "passos">;

/**
 * Ritmos de estudo. O padrão é o MÍNIMO (3 h por semana): quem tem mais tempo escolhe 2x ou 3x e o caminho encurta.
 * Os prazos do roadmap são sempre pensados para o ritmo mínimo.
 */
export const RITMOS = [
  { fator: 1, horasPorSemana: 3, rotulo: "3 h por semana", nota: "ritmo mínimo" },
  { fator: 2, horasPorSemana: 6, rotulo: "6 h por semana", nota: "2x mais rápido" },
  { fator: 3, horasPorSemana: 9, rotulo: "9 h por semana", nota: "3x mais rápido" },
] as const;
export const RITMO_MINIMO = RITMOS[0];

// Estimativas médias para quem está aprendendo: um tópico (ler, entender e treinar) e um passo da prática (fazer e documentar)
const HORAS_POR_TOPICO = 3;
const HORAS_POR_PASSO = 2;
const HORAS_MINIMAS_DA_ETAPA = 8;
/** Trilhas antigas, sem tópicos nem passos: usa as semanas que a IA deu, que foram pensadas para 6 h por semana. */
const HORAS_POR_SEMANA_DAS_ANTIGAS = 6;

/** Horas de estudo estimadas para uma etapa, pelo que ela pede (tópicos e prática). */
export function horasDaEtapa(e: Etapa) {
  const topicos = e.topicos?.length ?? 0;
  const passos = e.passos?.length ?? 0;
  if (topicos + passos === 0) return Math.max(HORAS_MINIMAS_DA_ETAPA, e.semanas * HORAS_POR_SEMANA_DAS_ANTIGAS);
  return Math.max(HORAS_MINIMAS_DA_ETAPA, topicos * HORAS_POR_TOPICO + passos * HORAS_POR_PASSO);
}

/** Semanas de uma etapa no ritmo escolhido (nunca menos de uma). */
export const semanasDaEtapa = (e: Etapa, horasPorSemana: number) => Math.max(1, Math.ceil(horasDaEtapa(e) / horasPorSemana));

/** Período de cada etapa (primeira e última semana) e o total, no ritmo escolhido. */
export function cronograma(etapas: Etapa[], horasPorSemana: number) {
  let atual = 0;
  const periodos = etapas.map((e) => {
    const inicio = atual + 1;
    atual += semanasDaEtapa(e, horasPorSemana);
    return { inicio, fim: atual };
  });
  return { periodos, semanas: atual, horas: etapas.reduce((soma, e) => soma + horasDaEtapa(e), 0) };
}

/** "6 semanas" ou, quando é longo, "20 semanas (cerca de 5 meses)". */
export function duracaoPorExtenso(semanas: number) {
  const base = `${semanas} ${semanas === 1 ? "semana" : "semanas"}`;
  if (semanas < 9) return base;
  const meses = Math.round(semanas / 4.345);
  return `${base} (cerca de ${meses} ${meses === 1 ? "mês" : "meses"})`;
}
