import { describe, expect, it } from "vitest";
import { caminhoDaOnda, ONDAS, pontoDaOnda } from "./onda";

describe("pontoDaOnda", () => {
  it("passa pelas pontas e pela junção das curvas", () => {
    const { principal } = ONDAS;
    expect(pontoDaOnda(principal, 0).y).toBeCloseTo(38, 1);
    expect(pontoDaOnda(principal, 720).y).toBeCloseTo(30, 1);
    expect(pontoDaOnda(principal, 1440).y).toBeCloseTo(34, 1);
  });

  it("acompanha a curva: valor conhecido e inclinação coerente", () => {
    const { principal } = ONDAS;
    expect(pontoDaOnda(principal, 551).y).toBeCloseTo(26.8, 0);
    // descendo no começo (y aumenta) e subindo no trecho seguinte (y diminui)
    expect(pontoDaOnda(principal, 60).inclinacao).toBeGreaterThan(0);
    expect(pontoDaOnda(principal, 400).inclinacao).toBeLessThan(0);
  });

  it("é contínua: dois pontos vizinhos têm alturas próximas", () => {
    for (const onda of Object.values(ONDAS)) {
      for (let x = 0; x < 1439; x += 37) {
        const a = pontoDaOnda(onda, x).y;
        const b = pontoDaOnda(onda, x + 1).y;
        expect(Math.abs(a - b)).toBeLessThan(2);
      }
    }
  });

  it("usa a borda para posições fora da onda", () => {
    expect(pontoDaOnda(ONDAS.principal, -50).y).toBeCloseTo(38, 1);
    expect(pontoDaOnda(ONDAS.principal, 5000).y).toBeCloseTo(34, 1);
  });
});

describe("caminhoDaOnda", () => {
  it("reproduz o desenho original da onda principal", () => {
    expect(caminhoDaOnda(ONDAS.principal, 81)).toBe(
      "M0 38 C 220 92 460 4 720 30 C 980 56 1200 96 1440 34 L1440 81 L0 81 Z",
    );
  });
});
