"use client";

import { useEffect, useRef } from "react";
import { Barbatana } from "@/components/barbatana";
import { type NomeDaOnda, ONDAS, pontoDaOnda } from "@/lib/onda";

/** Posição horizontal: `fracao` da largura da onda mais `px` de deslocamento. */
type Posicao = { fracao: number; px: number };

type Movimento =
  | { tipo: "fixo"; ancora: number }
  | {
      tipo: "vaiEVem";
      ancora: number;
      distancia: number;
      /** Distância usada em telas estreitas. */
      distanciaCurta: number;
      periodoMs: number;
    }
  | {
      tipo: "travessia";
      de: Posicao;
      ate: Posicao;
      duracaoMs: number;
      atrasoMs: number;
      /** Espelhada = nadando para a direita. */
      espelhada: boolean;
    };

const limitar = (valor: number, minimo: number, maximo: number) =>
  Math.min(Math.max(valor, minimo), maximo);
const misturar = (a: number, b: number, u: number) => a + (b - a) * u;
const suave = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const saida = (u: number) => 1 - (1 - u) ** 3;

/**
 * Nadadeira que acompanha a curva da onda: a base fica sobre a superfície e ela se inclina
 * junto com a onda enquanto nada. A caixa (`caixa`) deve ter o mesmo tamanho do SVG da onda.
 */
export function NadadeiraNaOnda({
  onda,
  caixa,
  movimento,
  largura,
  altura,
  afundamento = 4,
  saia = 14,
  className = "",
}: Readonly<{
  onda: NomeDaOnda;
  /** Classes de posição da caixa, iguais às do SVG da onda (ex.: "inset-x-0 top-0 h-[72px]"). */
  caixa: string;
  movimento: Movimento;
  largura: number;
  altura: number;
  /** Quanto a base afunda na água, em px. */
  afundamento?: number;
  /** Prolongamento da base para dentro da água, em px: cobre brechas sobre a onda. */
  saia?: number;
  /** Cor (texto) e opacidade da nadadeira. */
  className?: string;
}>) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const nadadeiraRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = caixaRef.current;
    const elemento = nadadeiraRef.current;
    if (!area || !elemento) return;

    const forma = ONDAS[onda];
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let larguraPx = 0;
    let alturaPx = 0;
    let ultimo = { x: 0, escala: -1 };

    const medir = () => {
      const r = area.getBoundingClientRect();
      larguraPx = r.width;
      alturaPx = r.height;
    };

    const posicionar = (x: number, escala: number) => {
      ultimo = { x, escala };
      const xNaOnda = limitar((x / larguraPx) * forma.largura, 0, forma.largura);
      const { y, inclinacao } = pontoDaOnda(forma, xNaOnda);
      const yPx = (y / forma.altura) * alturaPx;
      // A inclinação do SVG está em unidades do viewBox: converte para pixels
      const inclinacaoPx = (inclinacao * (alturaPx / forma.altura)) / (larguraPx / forma.largura);
      const graus = limitar((Math.atan(inclinacaoPx) * 180) / Math.PI, -35, 35);
      elemento.style.transform =
        `translate(${x - largura / 2}px, ${yPx - altura + afundamento}px) ` +
        `rotate(${graus}deg) scaleX(${escala})`;
      elemento.style.visibility = "visible";
    };

    const x = (p: Posicao) => p.fracao * larguraPx + p.px;

    // Onde a nadadeira está em cada instante (t em ms desde que a animação começou)
    const estado = (t: number): { x: number; escala: number; fim?: boolean } => {
      if (movimento.tipo === "fixo") return { x: movimento.ancora * larguraPx, escala: -1, fim: true };
      if (movimento.tipo === "travessia") {
        const u = limitar((t - movimento.atrasoMs) / movimento.duracaoMs, 0, 1);
        return {
          x: misturar(x(movimento.de), x(movimento.ate), saida(u)),
          escala: movimento.espelhada ? -1 : 1,
          fim: u >= 1,
        };
      }
      const d = larguraPx < 700 ? movimento.distanciaCurta : movimento.distancia;
      const u = (t % movimento.periodoMs) / movimento.periodoMs;
      const inicio = movimento.ancora * larguraPx;
      // Vai para a direita (espelhada), vira, volta para a esquerda e vira de novo
      if (u < 0.46) return { x: inicio + d * suave(u / 0.46), escala: -1 };
      if (u < 0.5) return { x: inicio + d, escala: misturar(-1, 1, (u - 0.46) / 0.04) };
      if (u < 0.96) return { x: inicio + d * (1 - suave((u - 0.5) / 0.46)), escala: 1 };
      return { x: inicio, escala: misturar(1, -1, (u - 0.96) / 0.04) };
    };

    let quadro = 0;
    let inicioDaAnimacao = 0;
    let visivel = true;

    const passo = (agora: number) => {
      const e = estado(agora - inicioDaAnimacao);
      posicionar(e.x, e.escala);
      quadro = e.fim ? 0 : requestAnimationFrame(passo);
    };
    const iniciar = () => {
      if (quadro || reduzido || !visivel) return;
      quadro = requestAnimationFrame(passo);
    };

    medir();
    inicioDaAnimacao = performance.now();
    const primeiro = estado(reduzido ? 1e9 : 0);
    posicionar(primeiro.x, primeiro.escala);
    iniciar();

    const aoRedimensionar = new ResizeObserver(() => {
      medir();
      posicionar(estado(performance.now() - inicioDaAnimacao).x, ultimo.escala);
    });
    aoRedimensionar.observe(area);

    // Só anima enquanto a onda está à vista
    const aoAparecer = new IntersectionObserver(([entrada]) => {
      visivel = entrada.isIntersecting;
      if (!visivel) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      } else {
        iniciar();
      }
    });
    aoAparecer.observe(area);

    return () => {
      cancelAnimationFrame(quadro);
      aoRedimensionar.disconnect();
      aoAparecer.disconnect();
    };
  }, [onda, movimento, largura, altura, afundamento]);

  // A saia é proporcional ao desenho: altura px correspondem a 52 unidades
  const unidadesDaSaia = Math.round((saia / altura) * 52);

  return (
    <div ref={caixaRef} aria-hidden="true" className={`pointer-events-none absolute ${caixa}`}>
      <div
        ref={nadadeiraRef}
        className={className}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: largura,
          height: altura + saia,
          // Gira em torno do centro da base da nadadeira (a saia fica abaixo desse ponto)
          transformOrigin: `50% ${altura}px`,
          visibility: "hidden",
          willChange: "transform",
        }}
      >
        <Barbatana largura={largura} altura={altura + saia} saia={unidadesDaSaia} />
      </div>
    </div>
  );
}
