"use client";

import { startTransition, useActionState, useTransition } from "react";
import { criarTrilhaDaVaga, removerVaga, type EstadoDaTrilha } from "@/app/(site)/conta/acoes";
import { calcularMatch, classeDoMatch, type PerfilProfissional } from "@/lib/conta/match";
import { HORAS } from "@/lib/trilhas/opcoes";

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

/** Vaga salva com o match, o que falta aprender e a criação de uma trilha para ela. */
export function VagaSalva({ vaga, perfil }: { vaga: VagaSalvaVisao; perfil: PerfilProfissional }) {
  const match = calcularMatch(perfil, vaga);
  const [estado, acao, criando] = useActionState<EstadoDaTrilha, FormData>(criarTrilhaDaVaga, { situacao: "inicial" });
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

      <form
      // Sem o atributo `action`, o React não limpa os campos depois de enviar
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
      className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="vagaId" value={vaga.vagaId} />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor={`horas-${vaga.vagaId}`}>
            Tempo por semana
          </label>
          <select
            id={`horas-${vaga.vagaId}`}
            name="horas"
            defaultValue="6"
            className="rounded-lg border border-azul-claro bg-white px-3 py-2"
          >
            {Object.entries(HORAS).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={criando}
          className="cursor-pointer rounded-full bg-azul px-5 py-2.5 font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          {criando ? "Montando a trilha..." : "Criar trilha para esta vaga"}
        </button>
      </form>
      <p className="text-sm" role="status">
        {estado.situacao === "pronta" && <span className="text-emerald-800">Trilha criada! Veja em &quot;Minhas trilhas&quot;, logo abaixo.</span>}
        {estado.situacao === "erro" && <span className="text-red-700">{estado.mensagem}</span>}
      </p>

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
