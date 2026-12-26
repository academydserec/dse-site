import { describe, expect, it } from "vitest";
import { cronograma, duracaoPorExtenso, horasDaEtapa, RITMO_MINIMO, RITMOS, semanasDaEtapa } from "./ritmo";

const etapa = (topicos: number, passos: number, semanas = 1) => ({
  semanas,
  topicos: Array.from({ length: topicos }, (_, i) => `t${i}`),
  passos: Array.from({ length: passos }, (_, i) => `p${i}`),
});

describe("horasDaEtapa", () => {
  it("soma tópicos e passos da prática, com um mínimo por etapa", () => {
    expect(horasDaEtapa(etapa(4, 5))).toBe(22); // 4×3 + 5×2
    expect(horasDaEtapa(etapa(1, 1))).toBe(8); // 5 h, sobe para o mínimo
  });

  it("para trilhas antigas, sem tópicos nem passos, usa as semanas dadas (6 h por semana)", () => {
    expect(horasDaEtapa({ semanas: 3 })).toBe(18);
    expect(horasDaEtapa({ semanas: 1 })).toBe(8);
  });
});

describe("ritmos", () => {
  it("o padrão é o mínimo e 2x e 3x são múltiplos dele", () => {
    expect(RITMO_MINIMO.horasPorSemana).toBe(3);
    expect(RITMOS.map((r) => r.horasPorSemana / RITMO_MINIMO.horasPorSemana)).toEqual([1, 2, 3]);
  });

  it("com mais dedicação o caminho encurta, mas nunca fica abaixo de uma semana por etapa", () => {
    const e = etapa(4, 5); // 22 h
    expect(semanasDaEtapa(e, 3)).toBe(8);
    expect(semanasDaEtapa(e, 6)).toBe(4);
    expect(semanasDaEtapa(e, 9)).toBe(3);
    expect(semanasDaEtapa(etapa(1, 1), 9)).toBe(1);
  });
});

describe("cronograma", () => {
  const etapas = [etapa(4, 5), etapa(4, 5), etapa(3, 4)]; // 22 h, 22 h, 17 h
  it("numera as semanas em sequência e soma o total", () => {
    expect(cronograma(etapas, 3)).toEqual({ periodos: [{ inicio: 1, fim: 8 }, { inicio: 9, fim: 16 }, { inicio: 17, fim: 22 }], semanas: 22, horas: 61 });
  });

  it("no ritmo 3x o total é bem menor, na faixa de um terço", () => {
    const lento = cronograma(etapas, 3).semanas;
    const rapido = cronograma(etapas, 9).semanas;
    expect(rapido).toBeLessThan(lento);
    expect(rapido).toBeLessThanOrEqual(Math.ceil(lento / 3) + etapas.length); // arredondar por etapa pode somar até uma semana a mais em cada
  });
});

describe("duracaoPorExtenso", () => {
  it("usa meses quando o caminho é longo", () => {
    expect(duracaoPorExtenso(1)).toBe("1 semana");
    expect(duracaoPorExtenso(8)).toBe("8 semanas");
    expect(duracaoPorExtenso(22)).toBe("22 semanas (cerca de 5 meses)");
    expect(duracaoPorExtenso(9)).toBe("9 semanas (cerca de 2 meses)");
  });
});
