"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { NadadeiraNaOnda } from "@/components/nadadeira-na-onda";
import { caminhoDaOnda, ONDAS } from "@/lib/onda";

// Cada tubarão cruza a tela seguindo a onda; os objetos ficam aqui para não reiniciar a animação
const TUBARAO_A = {
  tipo: "travessia",
  de: { fracao: 0, px: -90 },
  ate: { fracao: 0.36, px: 0 },
  duracaoMs: 4000,
  atrasoMs: 0,
  espelhada: true,
} as const;
const TUBARAO_B = {
  tipo: "travessia",
  de: { fracao: 1, px: 0 },
  ate: { fracao: 0.66, px: 0 },
  duracaoMs: 4000,
  atrasoMs: 200,
  espelhada: false,
} as const;
const TUBARAO_C = {
  tipo: "travessia",
  de: { fracao: 0, px: -60 },
  ate: { fracao: 0.16, px: 0 },
  duracaoMs: 4000,
  atrasoMs: 500,
  espelhada: true,
} as const;

// Vale por carregamento da página: navegar de volta ao início não repete a abertura
let jaMostrada = false;

/** Tela de abertura com a logo e os tubarões. Fecha sozinha, com clique, Esc ou o mouse sobre a logo. */
export function Abertura() {
  const [fase, setFase] = useState<"aberta" | "saindo" | "fechada">(
    jaMostrada ? "fechada" : "aberta",
  );
  const inicio = useRef(0);

  useEffect(() => {
    if (jaMostrada) return;
    inicio.current = Date.now();
    let fim: ReturnType<typeof setTimeout>;
    let fechando = false;

    const fechar = () => {
      if (fechando) return;
      fechando = true;
      setFase("saindo");
      fim = setTimeout(() => {
        jaMostrada = true;
        setFase("fechada");
      }, 500);
    };

    const automatico = setTimeout(fechar, 3200);
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("fechar-abertura", fechar);

    return () => {
      clearTimeout(automatico);
      clearTimeout(fim);
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("fechar-abertura", fechar);
    };
  }, []);

  if (fase === "fechada") return null;

  const fechar = () => window.dispatchEvent(new Event("fechar-abertura"));

  return (
    <div className={`abertura ${fase === "saindo" ? "abertura-saindo" : ""}`} onClick={fechar}>
      <div className="fundo-marca relative flex h-dvh max-h-215 flex-col items-center justify-center gap-10 overflow-hidden pb-12">
        <div
          className="abertura-logo w-[min(440px,78vw)] py-6"
          onMouseMove={() => Date.now() - inicio.current > 900 && fechar()}
        >
          <Image
            className="h-auto w-full"
            src="/brand/dse-logo.png"
            unoptimized
            alt="DSE — Data Science Engineering Community"
            width={1642}
            height={271}
            priority
          />
        </div>
        <button
          className="relative z-10 cursor-pointer rounded-full border border-white bg-transparent px-6 py-3 text-sm font-semibold text-white"
          type="button"
          onClick={fechar}
        >
          Entrar no site
        </button>
        <svg
          aria-hidden="true"
          className="absolute -bottom-px left-0 block h-[90px] w-full text-fundo"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            d={caminhoDaOnda(ONDAS.abertura, 80)}
          />
        </svg>
        <NadadeiraNaOnda onda="abertura" caixa="inset-x-0 -bottom-px h-[90px]" className="text-fundo" largura={76} altura={58} movimento={TUBARAO_A} />
        <NadadeiraNaOnda onda="abertura" caixa="inset-x-0 -bottom-px h-[90px]" className="text-fundo" largura={60} altura={46} movimento={TUBARAO_B} />
        <NadadeiraNaOnda onda="abertura" caixa="inset-x-0 -bottom-px h-[90px]" className="text-fundo opacity-55" largura={40} altura={31} movimento={TUBARAO_C} />
      </div>
    </div>
  );
}
