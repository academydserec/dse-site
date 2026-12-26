"use client";

import { useState } from "react";
import { cronograma, duracaoPorExtenso, RITMO_MINIMO, RITMOS } from "@/lib/trilhas/ritmo";
import { buscaNoGithub, type Trilha } from "@/lib/trilhas/trilha";
import { ferramentasConhecidas } from "@/lib/vagas/tratar";

/** Busca pela fonte de estudo: a IA só diz o nome, o endereço quem monta é o site. */
const buscaNaWeb = (termo: string) => `https://duckduckgo.com/?q=${encodeURIComponent(termo)}`;
const chip = "rounded-full bg-azul-suave px-3 py-1 text-sm";
const periodoDe = (inicio: number, fim: number) => (inicio === fim ? `semana ${inicio}` : `semanas ${inicio} a ${fim}`);

/** O que só existe para quem está seguindo a trilha: o que já fez e como registrar. */
export type ProgressoNoRoadmap = {
  concluidas: number[];
  topicos: string[];
  repositorios: Record<string, string>;
  ocupado: boolean;
  marcar: (etapa: number, feita: boolean) => void;
  marcarTopico: (etapa: number, topico: number, feito: boolean) => void;
  guardarRepositorio: (etapa: number, link: string) => void;
  /** Ferramentas da etapa que dá para acrescentar ao perfil. */
  sugestoes: (etapa: number) => string[];
  adicionarAoPerfil: (ferramentas: string[]) => void;
};

/** Em que a trilha se baseou: quantas vagas foram analisadas e o que elas mais pedem. */
function BaseDaTrilha({ base }: { base: NonNullable<Trilha["base"]> }) {
  const de = { nível: "do nível", área: "da área (poucas vagas neste nível)", geral: "de dados em geral (poucas vagas nesta área)" }[base.escopo];
  const lista = (itens: [string, number][]) => itens.slice(0, 5).map(([nome, n]) => `${nome} (${n})`).join(" · ");
  return (
    <div className="rounded-2xl bg-azul-suave p-4 text-sm" role="note">
      <p className="font-semibold">
        Montado a partir de {base.vagas} {base.vagas === 1 ? "vaga" : "vagas"} {de} analisadas esta semana
      </p>
      {base.ferramentas.length > 0 && (
        <p>
          <strong>Ferramentas mais pedidas:</strong> {lista(base.ferramentas)}
        </p>
      )}
      {base.competencias.length > 0 && (
        <p>
          <strong>Competências mais pedidas:</strong> {lista(base.competencias)}
        </p>
      )}
      <p className="text-texto-secundario">Os números entre parênteses são quantas vagas pedem cada item.</p>
    </div>
  );
}

function Bloco({ titulo, itens, numerado = false }: { titulo: string; itens?: string[]; numerado?: boolean }) {
  if (!itens?.length) return null;
  const Lista = numerado ? "ol" : "ul";
  return (
    <div>
      <p className="font-semibold">{titulo}</p>
      <Lista className={`space-y-1 pl-5 ${numerado ? "list-decimal" : "list-disc"}`}>
        {itens.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </Lista>
    </div>
  );
}

/** "12 vagas pedem SQL": quantas vagas abertas da semana citam o que a ferramenta representa. */
function Demanda({ ferramenta, contagem }: { ferramenta: string; contagem?: Record<string, number> }) {
  const [conhecida] = ferramentasConhecidas([ferramenta]);
  const total = conhecida ? (contagem?.[conhecida] ?? 0) : 0;
  if (!total) return null;
  return (
    <span className="ml-1.5 text-xs text-texto-secundario">
      {total} {total === 1 ? "vaga pede" : "vagas pedem"} {conhecida}
    </span>
  );
}

function Repositorio({ etapa, progresso }: { etapa: number; progresso: ProgressoNoRoadmap }) {
  const atual = progresso.repositorios[etapa] ?? "";
  return (
    <form
      className="flex w-full flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        progresso.guardarRepositorio(etapa, String(new FormData(e.currentTarget).get("link")));
      }}
    >
      <label className="text-sm font-semibold" htmlFor={`repo-${etapa}`}>
        Repositório do seu projeto (entra no seu portfólio)
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={`repo-${etapa}`}
          name="link"
          key={atual}
          defaultValue={atual}
          maxLength={200}
          placeholder="https://github.com/voce/projeto"
          className="min-w-0 flex-[1_1_14rem] rounded-lg border border-azul-claro bg-white px-3 py-2 text-sm"
        />
        <button type="submit" disabled={progresso.ocupado} className="cursor-pointer rounded-full border border-azul px-4 py-2 text-sm font-semibold disabled:opacity-60">
          Salvar link
        </button>
      </div>
    </form>
  );
}

/** A trilha como um caminho: ponto de partida, etapas em ordem (com o período de cada uma) e a meta. */
export function Roadmap({
  trilha,
  meta,
  contagem,
  progresso,
  destaque,
}: {
  trilha: Trilha;
  meta: string;
  contagem?: Record<string, number>;
  progresso?: ProgressoNoRoadmap;
  /** Ferramenta (como as vagas a chamam) cuja primeira etapa deve ficar em evidência. */
  destaque?: string;
}) {
  const etapaEmDestaque = destaque ? trilha.etapas.findIndex((e) => ferramentasConhecidas(e.ferramentas).includes(destaque)) : -1;
  // Os prazos são estimados para o ritmo mínimo; quem tem mais tempo escolhe 2x ou 3x
  const [ritmo, setRitmo] = useState<number>(RITMO_MINIMO.horasPorSemana);
  const plano = cronograma(trilha.etapas, ritmo);
  const periodos = plano.periodos.map((p) => periodoDe(p.inicio, p.fim));
  const total = plano.semanas;

  return (
    <article className="flex flex-col gap-4" aria-label="Roadmap de estudos">
      <header className="flex flex-col gap-1">
        <h3 className="text-2xl font-bold">{trilha.titulo}</h3>
        <p className="text-texto-secundario">{trilha.resumo}</p>
        <p className="text-sm font-semibold text-azul">
          {trilha.etapas.length} etapas · cerca de {duracaoPorExtenso(total)} · ~{plano.horas} h de estudo
        </p>
        {trilha.base && <BaseDaTrilha base={trilha.base} />}
        <div role="group" aria-label="Seu ritmo de estudo" className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Seu ritmo:</span>
          {RITMOS.map((r) => (
            <button
              key={r.fator}
              type="button"
              aria-pressed={ritmo === r.horasPorSemana}
              onClick={() => setRitmo(r.horasPorSemana)}
              className={`min-h-10 cursor-pointer rounded-full border border-azul px-4 py-2 text-sm ${ritmo === r.horasPorSemana ? "bg-azul text-white" : "bg-white"}`}
            >
              {r.rotulo} <span className="opacity-80">· {r.nota}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-texto-secundario" role="note">
          Os prazos são estimados para quem estuda cerca de {RITMO_MINIMO.horasPorSemana} horas por semana, o ritmo mínimo. Com 2x ou 3x mais
          dedicação, o caminho fica aproximadamente 2x ou 3x mais curto. São estimativas: cada pessoa tem o seu tempo.
        </p>
      </header>

      {/* A linha vertical fica atrás dos marcadores */}
      <ol className="relative flex flex-col gap-5 before:absolute before:top-4 before:bottom-4 before:left-[1.1rem] before:w-0.5 before:bg-azul-claro">
        <li className="relative flex items-center gap-4">
          <span className="z-10 size-9 shrink-0 rounded-full border-4 border-azul bg-white" aria-hidden="true" />
          <p className="font-semibold">Você está aqui</p>
        </li>
        {trilha.etapas.map((etapa, i) => {
          const feita = progresso?.concluidas.includes(i) ?? false;
          const sugestoes = feita ? progresso!.sugestoes(i) : [];
          const temDetalhes = etapa.topicos?.length || etapa.passos?.length || etapa.pronto?.length || etapa.ondeEstudar?.length;
          return (
            <li className="relative flex gap-4" key={`${i}-${etapa.titulo}`} data-destaque={i === etapaEmDestaque ? "" : undefined}>
              <span
                aria-hidden="true"
                className={`z-10 flex size-9 shrink-0 items-center justify-center rounded-full font-titulo font-bold text-white ${feita ? "bg-emerald-600" : "bg-azul"}`}
              >
                {feita ? "✓" : i + 1}
              </span>
              <div className={`flex min-w-0 flex-1 flex-col gap-3 rounded-3xl bg-fundo p-5 ${i === etapaEmDestaque ? "ring-2 ring-azul" : ""}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <h4 className="text-lg font-bold">{etapa.titulo}</h4>
                  <span className={chip}>{periodos[i]}</span>
                  {i === etapaEmDestaque && <span className="rounded-full bg-amber-300 px-3 py-1 text-sm font-semibold text-marinho">Ensina {destaque}</span>}
                </div>
                {etapa.porque && <p className="text-texto-secundario">{etapa.porque}</p>}
                <Bloco titulo="Ao fim desta etapa você consegue" itens={etapa.objetivos} />
                {etapa.ferramentas.length > 0 && (
                  <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Ferramentas open-source">
                    {etapa.ferramentas.map((f, j) => (
                      <li key={j}>
                        <a className={`${chip} inline-block no-underline`} href={buscaNoGithub(f)} target="_blank" rel="noopener noreferrer">
                          {f}
                        </a>
                        <Demanda ferramenta={f} contagem={contagem} />
                      </li>
                    ))}
                  </ul>
                )}
                {etapa.dica && (
                  <p className="rounded-2xl border-l-4 border-azul bg-azul-suave px-4 py-3 text-sm">
                    <strong>Conselho do mentor:</strong> {etapa.dica}
                  </p>
                )}
                {temDetalhes ? (
                  <details className="rounded-2xl bg-white p-4">
                    <summary className="cursor-pointer font-semibold text-azul">Ver detalhes: o que estudar e como praticar</summary>
                    <div className="mt-3 flex flex-col gap-4 text-sm">
                      {progresso && etapa.topicos?.length ? (
                        <fieldset className="flex flex-col gap-2">
                          <legend className="mb-1 font-semibold">O que estudar (marque o que já viu)</legend>
                          {etapa.topicos.map((t, j) => (
                            <label key={j} className="flex cursor-pointer items-start gap-2">
                              <input
                                type="checkbox"
                                className="mt-0.5 size-4 shrink-0"
                                checked={progresso.topicos.includes(`${i}-${j}`)}
                                onChange={(e) => progresso.marcarTopico(i, j, e.target.checked)}
                              />
                              <span>{t}</span>
                            </label>
                          ))}
                        </fieldset>
                      ) : (
                        <Bloco titulo="O que estudar" itens={etapa.topicos} />
                      )}
                      <Bloco titulo="Como fazer a prática" itens={etapa.passos} numerado />
                      <Bloco titulo="Você está pronto para avançar quando" itens={etapa.pronto} />
                      {etapa.ondeEstudar?.length ? (
                        <div>
                          <p className="font-semibold">Onde estudar (gratuito)</p>
                          <ul className="list-disc space-y-1 pl-5">
                            {etapa.ondeEstudar.map((fonte, j) => (
                              <li key={j}>
                                <a href={buscaNaWeb(fonte)} target="_blank" rel="noopener noreferrer">
                                  {fonte}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </details>
                ) : null}
                <p className="text-sm">
                  <strong>Pratique:</strong> {etapa.projeto.nome}. {etapa.projeto.descricao}{" "}
                  <span className="text-texto-secundario">Entregue: {etapa.projeto.entregavel}</span>
                </p>
                {progresso && (
                  <label className="flex cursor-pointer items-center gap-3 self-start rounded-full border border-azul bg-white px-4 py-2 font-semibold has-checked:bg-azul-suave">
                    <input type="checkbox" className="size-4" checked={feita} onChange={(e) => progresso.marcar(i, e.target.checked)} />
                    Concluí esta etapa
                  </label>
                )}
                {progresso && sugestoes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-emerald-50 p-3 text-sm" role="status">
                    <span>
                      Aprendeu <strong>{sugestoes.join(", ")}</strong>? Coloque no perfil para melhorar o match.
                    </span>
                    <button
                      type="button"
                      disabled={progresso.ocupado}
                      onClick={() => progresso.adicionarAoPerfil(sugestoes)}
                      className="cursor-pointer rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
                    >
                      Adicionar ao meu perfil
                    </button>
                  </div>
                )}
                {progresso && (feita || progresso.repositorios[i]) && <Repositorio etapa={i} progresso={progresso} />}
              </div>
            </li>
          );
        })}
        <li className="relative flex items-center gap-4">
          <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" aria-hidden="true">
            ✓
          </span>
          <p className="font-semibold">Meta: {meta}</p>
        </li>
      </ol>
    </article>
  );
}
