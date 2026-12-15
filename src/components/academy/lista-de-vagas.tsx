"use client";

import { useState } from "react";
import type { Nivel, Vaga } from "@/lib/vagas/tratar";

const FILTROS: ("Todas" | Nivel)[] = ["Todas", "Estágio", "Júnior", "Pleno", "Sênior"];
const POR_PAGINA = 10;

function dataCurta(iso: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Recife" }).format(
    new Date(iso),
  );
}

/** Vagas com filtro por nível. A candidatura acontece sempre na página da Gupy. */
export function ListaDeVagas({ vagas, emailDeDenuncia }: { vagas: Vaga[]; emailDeDenuncia: string }) {
  const [nivel, setNivel] = useState<(typeof FILTROS)[number]>("Todas");
  const [mostrar, setMostrar] = useState(POR_PAGINA);

  const filtradas = vagas.filter((v) => nivel === "Todas" || v.nivel === nivel);
  const visiveis = filtradas.slice(0, mostrar);

  return (
    <div className="flex w-full flex-col gap-5">
      <div role="group" aria-label="Filtrar por nível" className="flex flex-wrap gap-3">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === nivel}
            onClick={() => {
              setNivel(f);
              setMostrar(POR_PAGINA);
            }}
            className={`min-h-11 cursor-pointer rounded-full border border-azul px-6 py-2.5 ${
              f === nivel ? "bg-azul text-white" : "bg-white"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="text-sm text-texto-secundario">
        {filtradas.length} {filtradas.length === 1 ? "vaga" : "vagas"}
      </p>

      {visiveis.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao">
          Nenhuma vaga neste nível agora. Tente outro filtro.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {visiveis.map((v) => (
            <li
              key={v.id}
              className="flex flex-wrap items-center gap-5 rounded-[2rem] bg-white px-6 py-5 shadow-cartao motion-safe:transition-transform motion-safe:hover:-translate-y-1 sm:px-7"
            >
              <span
                aria-hidden="true"
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-azul-suave text-azul"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="7" width="18" height="13" rx="3" />
                  <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18" />
                </svg>
              </span>
              <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
                <h3 className="text-[1.1875rem] font-bold wrap-break-word">{v.titulo}</h3>
                <p className="text-sm text-texto-secundario">
                  {v.empresa} · {v.local} · {v.nivel}
                  {dataCurta(v.publicadaEm) && ` · publicada em ${dataCurta(v.publicadaEm)}`}
                </p>
                {v.stack.length > 0 && (
                  <p className="mt-1 inline-block self-start rounded-full bg-azul-suave px-3.5 py-1 text-[0.8125rem]">
                    {v.stack.join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  className="py-2.5 text-sm text-texto-secundario"
                  href={`mailto:${emailDeDenuncia}?subject=${encodeURIComponent(`Denúncia da vaga ${v.id} (Gupy)`)}`}
                >
                  Denunciar
                </a>
                <a
                  className="rounded-full bg-azul px-6 py-3 font-semibold text-white no-underline"
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver na origem
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      {filtradas.length > visiveis.length && (
        <button
          type="button"
          className="min-h-11 cursor-pointer self-start rounded-full border border-azul px-6 py-2.5 font-semibold"
          onClick={() => setMostrar(mostrar + POR_PAGINA)}
        >
          Mostrar mais vagas
        </button>
      )}
    </div>
  );
}
