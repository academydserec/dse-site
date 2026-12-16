"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { removerVaga, salvarRoadmap } from "@/app/(site)/conta/acoes";
import { calcularMatch, classeDoMatch, type PerfilProfissional } from "@/lib/conta/match";
import { AREAS, NIVEIS_DE_TRILHA } from "@/lib/trilhas/opcoes";
import { areaDaVaga } from "@/lib/trilhas/vaga";

/** O roadmap geral mais próximo da vaga: área pelo título e nível pela vaga (ou pelo perfil). */
function roadmapDaVaga(titulo: string, nivelDaVaga: string, nivelDaPessoa: string | null) {
  const nivel = nivelDaVaga === "Não informado" ? nivelDaPessoa : nivelDaVaga;
  return {
    area: areaDaVaga(titulo),
    nivel: (nivel === "Sênior" ? "senior" : nivel === "Pleno" ? "pleno" : "junior") as keyof typeof NIVEIS_DE_TRILHA,
  };
}

export type VagaSalvaVisao = {
  vagaId: number;
  titulo: string;
  empresa: string;
  local: string;
  nivel: string;
  stack: string[];
  url: string;
};

export function EtiquetaDeMatch({ percentual }: { percentual: number | null }) {
  if (percentual === null) return null;
  const cor = percentual >= 75 ? "bg-emerald-100 text-emerald-900" : percentual >= 50 ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-900";
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${cor}`}>
      {percentual}% · {classeDoMatch(percentual)}
    </span>
  );
}

/** Vaga salva com o match, o que falta aprender e o roadmap geral indicado para ela. */
export function VagaSalva({ vaga, perfil }: { vaga: VagaSalvaVisao; perfil: PerfilProfissional }) {
  const match = calcularMatch(perfil, vaga);
  const roadmap = roadmapDaVaga(vaga.titulo, vaga.nivel, perfil.nivel);
  const [aviso, setAviso] = useState("");
  const [seguindo, iniciarSeguir] = useTransition();
  const [removendo, iniciarRemocao] = useTransition();

  return (
    <li className="flex flex-col gap-3 rounded-[2rem] bg-white p-6 shadow-cartao" id={`vaga-${vaga.vagaId}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg font-bold wrap-break-word">{vaga.titulo}</h3>
          <p className="text-sm text-texto-secundario">
            {vaga.empresa} · {vaga.local} · {vaga.nivel}
          </p>
        </div>
        <EtiquetaDeMatch percentual={match.percentual} />
      </div>

      {vaga.stack.length > 0 && (
        <p className="text-sm">
          {match.tem.length > 0 && (
            <span>
              <strong>Você tem:</strong> {match.tem.join(", ")}.{" "}
            </span>
          )}
          {match.faltam.length > 0 && (
            <span>
              <strong>Falta aprender:</strong> {match.faltam.join(", ")}.
            </span>
          )}
        </p>
      )}
      {match.percentual === null && (
        <p className="text-sm text-texto-secundario">Preencha o seu nível e as suas ferramentas para ver o match.</p>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-azul-suave p-4">
        <p className="text-sm">
          <strong>Roadmap indicado:</strong> {AREAS[roadmap.area]} · {NIVEIS_DE_TRILHA[roadmap.nivel].rotulo}
        </p>
        <button
          type="button"
          disabled={seguindo}
          className="cursor-pointer rounded-full bg-azul px-5 py-2.5 font-semibold text-white disabled:opacity-60"
          onClick={() =>
            iniciarSeguir(async () => {
              const r = await salvarRoadmap(roadmap.area, roadmap.nivel);
              setAviso("erro" in r ? r.erro : "Você está seguindo esta trilha.");
            })
          }
        >
          Seguir esta trilha
        </button>
        <p role="status" className="text-sm">
          {aviso} {aviso === "Você está seguindo esta trilha." && <Link href="/conta#trilhas">Ver abaixo</Link>}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <a className="rounded-full border border-azul px-5 py-2.5 font-semibold no-underline" href={vaga.url} target="_blank" rel="noopener noreferrer">
          Ver na origem
        </a>
        <button
          type="button"
          disabled={removendo}
          onClick={() => iniciarRemocao(() => removerVaga(vaga.vagaId))}
          className="cursor-pointer py-2.5 text-sm text-texto-secundario underline disabled:opacity-60"
        >
          Remover dos salvos
        </button>
      </div>
    </li>
  );
}
