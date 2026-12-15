"use client";

import { useState } from "react";
import { TrilhaGerada } from "@/components/academy/trilha-gerada";
import { AREAS } from "@/lib/trilhas/opcoes";
import type { Trilha } from "@/lib/trilhas/trilha";

type Area = keyof typeof AREAS;

/** As trilhas da semana (uma por área), iguais para todas as pessoas, em abas. */
export function TrilhasDaSemana({
  trilhas,
  demanda,
}: {
  trilhas: Partial<Record<Area, Trilha>>;
  demanda: Partial<Record<Area, string[]>>;
}) {
  const disponiveis = (Object.keys(AREAS) as Area[]).filter((a) => trilhas[a]);
  const [area, setArea] = useState<Area | undefined>(disponiveis[0]);
  const trilha = area ? trilhas[area] : undefined;

  if (!area || !trilha) return null;
  const ferramentas = demanda[area] ?? [];

  return (
    <div className="flex w-full flex-col gap-6">
      <div role="tablist" aria-label="Área da trilha" className="flex flex-wrap gap-3">
        {disponiveis.map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            id={`aba-${a}`}
            aria-selected={a === area}
            aria-controls="painel-da-trilha"
            onClick={() => setArea(a)}
            className={`min-h-11 cursor-pointer rounded-full border border-azul px-5 py-2.5 ${
              a === area ? "bg-azul text-white" : "bg-white"
            }`}
          >
            {AREAS[a]}
          </button>
        ))}
      </div>
      {ferramentas.length > 0 && (
        <p className="text-sm text-texto-secundario">
          Mais pedidas nas vagas desta semana: <strong>{ferramentas.join(" · ")}</strong>
        </p>
      )}
      <div id="painel-da-trilha" role="tabpanel" aria-labelledby={`aba-${area}`}>
        <TrilhaGerada trilha={trilha} area={area} />
      </div>
    </div>
  );
}
