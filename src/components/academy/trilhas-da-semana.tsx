"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { salvarRoadmap } from "@/app/(site)/conta/acoes";
import { IdeiaDoProjeto } from "@/components/academy/ideia-de-projeto";
import { Roadmap } from "@/components/academy/roadmap";
import { BotoesDeCompartilhar } from "@/components/botoes-de-compartilhar";
import { EtiquetaDeMatch } from "@/components/conta/vaga-salva";
import { calcularMatch, type PerfilProfissional } from "@/lib/conta/match";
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
  contagem,
  perfil,
  urlDoSite = "",
}: Pick<Semanal, "trilhas" | "demanda" | "projetos" | "contagem"> & {
  /** Perfil de quem entrou; ausente para quem não entrou. */
  perfil?: PerfilProfissional;
  /** Endereço público do site, para montar o link de compartilhamento. */
  urlDoSite?: string;
}) {
  const logado = perfil !== undefined;
  const areas = (Object.keys(AREAS) as Area[]).filter((a) => trilhas[a] || projetos[a]);
  const [area, setArea] = useState<Area | undefined>(areas[0]);
  // Começa no nível do perfil, se houver
  const [nivel, setNivel] = useState<Nivel>(
    perfil?.nivel === "Sênior" ? "senior" : perfil?.nivel === "Pleno" ? "pleno" : "junior",
  );
  // Resposta do "Salvar" por área e nível
  // Vindo de "Falta aprender X" no perfil: abre a área e o nível da vaga e põe a etapa que ensina X em evidência
  const [destaque, setDestaque] = useState<string | undefined>();
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const a = p.get("area"), n = p.get("nivel"), f = p.get("ferramenta");
    if (!a || !Object.hasOwn(AREAS, a)) return;
    // Estado que depende do endereço, só conhecido depois que a página abre no navegador
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setArea(a as Area);
    if (n && Object.hasOwn(NIVEIS_DE_TRILHA, n)) setNivel(n as Nivel);
    if (f) setDestaque(f);
    setTimeout(() => document.querySelector("[data-destaque]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 400);
  }, []);
  const [avisos, setAvisos] = useState<Record<string, string>>({});
  const [salvando, iniciar] = useTransition();

  if (!area) return null;
  const niveis = (Object.keys(NIVEIS_DE_TRILHA) as Nivel[]).filter((n) => trilhas[area]?.[n]);
  // Se a área não tem o nível escolhido, mostra o primeiro que houver
  const nivelVisivel = niveis.includes(nivel) ? nivel : niveis[0];
  const trilha = nivelVisivel ? trilhas[area]?.[nivelVisivel] : undefined;
  const ferramentas = (nivelVisivel && demanda[area]?.[nivelVisivel]) || [];
  const projeto = projetos[area];
  // Match da pessoa com este roadmap: as ferramentas que as vagas do nível pedem contra as do perfil
  const match =
    perfil && nivelVisivel && (perfil.nivel || perfil.stacks.length > 0)
      ? calcularMatch(perfil, { nivel: NIVEIS_DE_TRILHA[nivelVisivel].rotulo, stack: ferramentas })
      : null;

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
          {match && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-azul-suave p-4 text-sm">
              <span className="font-semibold">Seu match com este roadmap:</span>
              <EtiquetaDeMatch percentual={match.percentual} />
              {match.tem.length > 0 && <span>Você tem: {match.tem.join(", ")}.</span>}
              {match.faltam.length > 0 && <span>Falta aprender: {match.faltam.join(", ")}.</span>}
            </div>
          )}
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
                    setAvisos((a) => ({ ...a, [chave]: "erro" in r ? r.erro : "Você está seguindo esta trilha." }));
                  });
                }}
              >
                Seguir esta trilha
              </button>
            ) : (
              <Link className="rounded-full bg-azul px-6 py-2.5 font-semibold text-white no-underline" href="/conta/entrar?retorno=%2Facademy%23trilhas">
                Entrar para seguir esta trilha
              </Link>
            )}
            <p role="status" className="text-sm">
              {avisos[`${area}/${nivelVisivel}`]}
              {avisos[`${area}/${nivelVisivel}`] === "Você está seguindo esta trilha." && (
                <>
                  {" "}
                  <Link href="/conta#trilhas">Marcar o meu progresso</Link>
                </>
              )}
            </p>
          </div>
          <Roadmap contagem={contagem} destaque={destaque} trilha={trilha} meta={`vaga ${NIVEIS_DE_TRILHA[nivelVisivel].rotulo} em ${AREAS[area]}`} />
        </>
      )}

      {urlDoSite && trilha && nivelVisivel && (
        <BotoesDeCompartilhar
          url={`${urlDoSite}/academy?area=${area}&nivel=${nivelVisivel}#trilhas`}
          texto={`Roadmap de estudos de ${AREAS[area]} (${NIVEIS_DE_TRILHA[nivelVisivel].rotulo}) da DSE Academy:`}
        />
      )}

      {projeto && <IdeiaDoProjeto projeto={projeto} area={AREAS[area]} />}
    </div>
  );
}
