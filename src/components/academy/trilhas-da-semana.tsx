"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { salvarRoadmap } from "@/app/(site)/conta/acoes";
import { IdeiaDoProjeto } from "@/components/academy/ideia-de-projeto";
import { Roadmap } from "@/components/academy/roadmap";
import type { Semanal } from "@/lib/semanal/esquema";
import { AREAS, NIVEIS_DE_TRILHA } from "@/lib/trilhas/opcoes";

type Area = keyof typeof AREAS;
type Nivel = keyof typeof NIVEIS_DE_TRILHA;

const aba = (ativa: boolean) =>
  `min-h-11 cursor-pointer rounded-full border border-azul px-5 py-2.5 ${ativa ? "bg-azul text-white" : "bg-white"}`;

/** Roadmaps da semana por área e nível, e a ideia de projeto da área. Iguais para todas as pessoas. */
export function TrilhasDaSemana({
  trilhas,
  demanda,
  projetos,
  logado = false,
}: Pick<Semanal, "trilhas" | "demanda" | "projetos"> & { logado?: boolean }) {
  const areas = (Object.keys(AREAS) as Area[]).filter((a) => trilhas[a] || projetos[a]);
  const [area, setArea] = useState<Area | undefined>(areas[0]);
  const [nivel, setNivel] = useState<Nivel>("junior");
  // Resposta do "Salvar" por área e nível
  const [avisos, setAvisos] = useState<Record<string, string>>({});
  const [salvando, iniciar] = useTransition();

  if (!area) return null;
  const niveis = (Object.keys(NIVEIS_DE_TRILHA) as Nivel[]).filter((n) => trilhas[area]?.[n]);
  // Se a área não tem o nível escolhido, mostra o primeiro que houver
  const nivelVisivel = niveis.includes(nivel) ? nivel : niveis[0];
  const trilha = nivelVisivel ? trilhas[area]?.[nivelVisivel] : undefined;
  const ferramentas = (nivelVisivel && demanda[area]?.[nivelVisivel]) || [];
  const projeto = projetos[area];

  return (
    <div className="flex w-full flex-col gap-6">
      <div role="group" aria-label="Área" className="flex flex-wrap gap-3">
        {areas.map((a) => (
          <button key={a} type="button" aria-pressed={a === area} className={aba(a === area)} onClick={() => setArea(a)}>
            {AREAS[a]}
          </button>
        ))}
      </div>

      {trilha && nivelVisivel && (
        <>
          <div role="group" aria-label="Nível" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-semibold">Nível:</span>
            {niveis.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === nivelVisivel}
                className={aba(n === nivelVisivel)}
                onClick={() => setNivel(n)}
              >
                {NIVEIS_DE_TRILHA[n].rotulo}
              </button>
            ))}
          </div>
          {ferramentas.length > 0 && (
            <p className="text-sm text-texto-secundario">
              Mais pedidas nas vagas desta semana: <strong>{ferramentas.join(" · ")}</strong>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {logado ? (
              <button
                type="button"
                disabled={salvando}
                className="min-h-11 cursor-pointer rounded-full bg-azul px-6 py-2.5 font-semibold text-white disabled:opacity-60"
                onClick={() => {
                  const chave = `${area}/${nivelVisivel}`;
                  iniciar(async () => {
                    const r = await salvarRoadmap(area, nivelVisivel);
                    setAvisos((a) => ({ ...a, [chave]: "erro" in r ? r.erro : "Salvo no seu perfil." }));
                  });
                }}
              >
                Salvar este roadmap no meu perfil
              </button>
            ) : (
              <Link className="rounded-full bg-azul px-6 py-2.5 font-semibold text-white no-underline" href="/conta/entrar?retorno=%2Facademy%23trilhas">
                Entrar para salvar este roadmap
              </Link>
            )}
            <p role="status" className="text-sm">
              {avisos[`${area}/${nivelVisivel}`]}
              {avisos[`${area}/${nivelVisivel}`] === "Salvo no seu perfil." && (
                <>
                  {" "}
                  <Link href="/conta#trilhas">Ver em Minhas trilhas</Link>
                </>
              )}
            </p>
          </div>
          <Roadmap trilha={trilha} meta={`vaga ${NIVEIS_DE_TRILHA[nivelVisivel].rotulo} em ${AREAS[area]}`} />
        </>
      )}

      {projeto && <IdeiaDoProjeto projeto={projeto} area={AREAS[area]} />}
    </div>
  );
}
