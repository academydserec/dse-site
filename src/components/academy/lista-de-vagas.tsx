"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { alternarVaga } from "@/app/(site)/conta/acoes";
import { EtiquetaDeMatch } from "@/components/conta/vaga-salva";
import { calcularMatch, type PerfilProfissional } from "@/lib/conta/match";
import type { Nivel, Vaga } from "@/lib/vagas/tratar";

/** O que a lista sabe sobre quem está vendo: se está logada, o perfil e as vagas que já salvou. */
export type Acesso = { logado: boolean; perfil: PerfilProfissional; salvas: number[] };
export const ACESSO_ANONIMO: Acesso = { logado: false, perfil: { nivel: null, stacks: [] }, salvas: [] };

const FILTROS: ("Todas" | Nivel)[] = ["Todas", "Estágio", "Júnior", "Pleno", "Sênior"];
const POR_PAGINA = 10;

function dataCurta(iso: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Recife" }).format(
    new Date(iso),
  );
}

/** Vagas com filtro por nível. A candidatura acontece sempre na página da Gupy. */
export function ListaDeVagas({
  vagas,
  emailDeDenuncia,
  acesso = ACESSO_ANONIMO,
}: {
  vagas: Vaga[];
  emailDeDenuncia: string;
  acesso?: Acesso;
}) {
  const [nivel, setNivel] = useState<(typeof FILTROS)[number]>("Todas");
  const [mostrar, setMostrar] = useState(POR_PAGINA);
  const [salvas, setSalvas] = useState(new Set(acesso.salvas));
  const [aviso, setAviso] = useState("");
  const [salvando, iniciar] = useTransition();

  function alternar(id: number) {
    setAviso("");
    iniciar(async () => {
      const r = await alternarVaga(id);
      if ("erro" in r) return setAviso(r.erro);
      setSalvas((atual) => {
        const novo = new Set(atual);
        if (r.salva) novo.add(id);
        else novo.delete(id);
        return novo;
      });
    });
  }

  const filtradas = vagas.filter((v) => nivel === "Todas" || v.nivel === nivel);
  const visiveis = filtradas.slice(0, mostrar);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-azul-suave p-5">
        {!acesso.logado ? (
          <>
            <p>
              <strong>Veja o seu match com cada vaga:</strong> entre com o Google, informe o seu nível e as ferramentas
              que você usa, e salve as vagas que interessam.
            </p>
            <Link className="rounded-full bg-azul px-5 py-2.5 font-semibold text-white no-underline" href="/conta/entrar?retorno=%2Facademy%23vagas">
              Entrar
            </Link>
          </>
        ) : (
          <>
            <p>
              {acesso.perfil.nivel || acesso.perfil.stacks.length > 0 ? (
                <>
                  <strong>Match ligado.</strong> Cada vaga mostra o quanto combina com o seu perfil. Você tem {salvas.size}{" "}
                  {salvas.size === 1 ? "vaga salva" : "vagas salvas"}.
                </>
              ) : (
                <>
                  <strong>Falta um passo para ver o match:</strong> informe o seu nível e as ferramentas que você usa no
                  seu perfil.
                </>
              )}
            </p>
            <Link className="rounded-full bg-azul px-5 py-2.5 font-semibold text-white no-underline" href="/conta">
              Meu perfil e vagas salvas
            </Link>
          </>
        )}
      </div>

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
                {acesso.logado && (
                  <div>
                    <EtiquetaDeMatch percentual={calcularMatch(acesso.perfil, v).percentual} />
                  </div>
                )}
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
                {acesso.logado ? (
                  <button
                    type="button"
                    aria-pressed={salvas.has(v.id)}
                    disabled={salvando}
                    onClick={() => alternar(v.id)}
                    className={`min-h-11 cursor-pointer rounded-full border border-azul px-5 py-2.5 font-semibold disabled:opacity-60 ${
                      salvas.has(v.id) ? "bg-azul-suave" : "bg-white"
                    }`}
                  >
                    {salvas.has(v.id) ? "Salva" : "Salvar"}
                  </button>
                ) : (
                  <Link
                    className="min-h-11 rounded-full border border-azul px-5 py-2.5 font-semibold no-underline"
                    href="/conta/entrar?retorno=%2Facademy%23vagas"
                  >
                    Salvar
                  </Link>
                )}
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

      {aviso && (
        <p className="text-red-700" role="alert">
          {aviso}
        </p>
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
