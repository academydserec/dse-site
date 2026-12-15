"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Barbatana } from "@/components/barbatana";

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
            width={744}
            height={128}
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
            d="M0 40 C 240 56 480 24 720 40 C 960 56 1200 24 1440 40 L1440 80 L0 80 Z"
          />
        </svg>
        <Barbatana className="abertura-nadadeira abertura-nadadeira-a text-fundo" largura={76} altura={64} />
        <Barbatana className="abertura-nadadeira abertura-nadadeira-b text-fundo" largura={60} altura={50} />
        <Barbatana className="abertura-nadadeira abertura-nadadeira-c text-fundo" largura={40} altura={34} />
      </div>
    </div>
  );
}
