/**
 * Geometria das ondas do site, para as nadadeiras acompanharem a curva exata.
 * Cada onda é uma sequência de curvas de Bézier cúbicas, em unidades do viewBox do SVG.
 */
export type Segmento = readonly [number, number, number, number, number, number, number, number];

export type Onda = {
  largura: number;
  altura: number;
  segmentos: readonly Segmento[];
};

export const ONDAS = {
  /** Onda do topo das páginas e do rodapé. */
  principal: {
    largura: 1440,
    altura: 80,
    segmentos: [
      [0, 38, 220, 92, 460, 4, 720, 30],
      [720, 30, 980, 56, 1200, 96, 1440, 34],
    ],
  },
  /** Onda da tela de abertura. */
  abertura: {
    largura: 1440,
    altura: 80,
    segmentos: [
      [0, 40, 240, 56, 480, 24, 720, 40],
      [720, 40, 960, 56, 1200, 24, 1440, 40],
    ],
  },
} as const satisfies Record<string, Onda>;

export type NomeDaOnda = keyof typeof ONDAS;

/** Caminho SVG da onda, fechado por baixo até `fundo`. */
export function caminhoDaOnda(onda: Onda, fundo: number) {
  const [primeiro, ...resto] = onda.segmentos;
  const curva = (s: Segmento) => `C ${s[2]} ${s[3]} ${s[4]} ${s[5]} ${s[6]} ${s[7]}`;
  return [
    `M${primeiro[0]} ${primeiro[1]}`,
    curva(primeiro),
    ...resto.map(curva),
    `L${onda.largura} ${fundo} L0 ${fundo} Z`,
  ].join(" ");
}

const bezier = (t: number, a: number, b: number, c: number, d: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

const derivada = (t: number, a: number, b: number, c: number, d: number) => {
  const u = 1 - t;
  return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c);
};

/**
 * Altura (y) e inclinação (dy/dx) da onda na posição `x`, em unidades do viewBox.
 * Fora dos limites, usa a borda mais próxima.
 */
export function pontoDaOnda(onda: Onda, x: number) {
  const alvo = Math.min(Math.max(x, 0), onda.largura);
  const segmento = onda.segmentos.find((s) => alvo <= s[6]) ?? onda.segmentos[onda.segmentos.length - 1];
  const [x0, y0, x1, y1, x2, y2, x3, y3] = segmento;

  // x cresce com t, então a busca binária acha o t correspondente
  let menor = 0;
  let maior = 1;
  for (let i = 0; i < 30; i++) {
    const meio = (menor + maior) / 2;
    if (bezier(meio, x0, x1, x2, x3) < alvo) menor = meio;
    else maior = meio;
  }
  const t = (menor + maior) / 2;
  const dx = derivada(t, x0, x1, x2, x3);
  return {
    y: bezier(t, y0, y1, y2, y3),
    inclinacao: dx === 0 ? 0 : derivada(t, y0, y1, y2, y3) / dx,
  };
}
