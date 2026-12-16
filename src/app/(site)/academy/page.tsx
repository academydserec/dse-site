import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Aparecer } from "@/components/aparecer";
import { TrilhasComConta } from "@/components/academy/trilhas-com-conta";
import { TrilhasDaSemana } from "@/components/academy/trilhas-da-semana";
import { LinkDaConta } from "@/components/academy/link-da-conta";
import { SecaoDeVagas } from "@/components/academy/secao-de-vagas";
import { SeloNovidades } from "@/components/academy/selo-novidades";
import { Cartao } from "@/components/cartao";
import { Topo } from "@/components/topo";
import { LINKS_DA_COMUNIDADE } from "@/lib/conteudo";
import { RECURSOS } from "@/lib/recursos";
import { lerSemanal } from "@/lib/semanal/ler";

export const metadata: Metadata = {
  title: "Academy",
  description: "Vagas em dados, trilhas de estudo geradas por IA e projetos open-source da DSE.",
};

const SUBMENU = [
  { href: "#vagas", rotulo: "Vagas" },
  { href: "#trilhas", rotulo: "Roadmaps" },
  { href: "#projetos", rotulo: "Projetos" },
  { href: "#videos", rotulo: "Vídeos" },
  { href: "/spotlight", rotulo: "Spotlight" },
];

const PROJETOS = [
  "Jan · Verão e malha aérea",
  "Fev · Carnaval",
  "Mar · Mercado de trabalho das mulheres",
];

const GITHUB = "https://github.com/academydserec";
const YOUTUBE = LINKS_DA_COMUNIDADE.find((l) => l.nome === "YouTube")?.url ?? "https://www.youtube.com/@dsebrasil";

export default function Academy() {
  if (!RECURSOS.academy) notFound();
  const { trilhas, demanda, projetos, geradoEm } = lerSemanal();
  const temTrilhas = Object.keys(trilhas).length > 0;
  return (
    <>
      <Topo>
        <p className="rounded-full bg-white/12 px-4 py-2 text-sm font-semibold">
          Vagas · trilhas · projetos open-source
        </p>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">DSE Academy</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Encontre vagas em dados, siga as trilhas de estudo da semana e pratique com projetos open-source.
        </p>
        <nav aria-label="Academy" className="flex flex-wrap gap-2 text-[0.9375rem]">
          {SUBMENU.map((l) => (
            <a key={l.href} className="rounded-full bg-white/10 px-4.5 py-2.5 text-white no-underline" href={l.href}>
              {l.rotulo}
              {l.href === "#projetos" && <SeloNovidades className="ml-2 align-middle" />}
            </a>
          ))}
          <Suspense
            fallback={
              <a className="rounded-full bg-white/10 px-4.5 py-2.5 text-white no-underline" href="/conta/entrar?retorno=%2Facademy">
                Entrar
              </a>
            }
          >
            <LinkDaConta />
          </Suspense>
        </nav>
      </Topo>

      <main className="mx-auto flex max-w-280 flex-col gap-16 px-4 pb-16 pt-4 sm:px-6">
        <section id="vagas" className="flex scroll-mt-6 flex-col gap-5">
          <Aparecer>
            <h2 className="text-[1.875rem] font-bold">Portal de Vagas em Dados</h2>
          </Aparecer>
          <p className="text-texto-secundario">
            Vagas de analista, engenharia, ciência de dados e IA coletadas do Portal Gupy uma vez por semana e
            conferidas pela DSE: só entram links da Gupy, vagas abertas e da área de dados.
          </p>
          <SecaoDeVagas />
        </section>

        <section id="trilhas" className="flex scroll-mt-6 flex-col gap-5">
          <Aparecer>
            <h2 className="text-[1.875rem] font-bold">Roadmaps de estudo da semana</h2>
          </Aparecer>
          <p className="text-texto-secundario">
            Um roadmap para cada área e nível (júnior, pleno e sênior), montado por IA toda semana a partir das
            ferramentas que as vagas pedem, com conselhos de mentor, só com ferramentas open-source, e uma ideia de
            projeto por área. É o mesmo para todas as pessoas. Confira as ferramentas e os projetos antes de seguir.
          </p>
          {temTrilhas ? (
            <Cartao className="border-t-[6px] border-azul">
              <Suspense fallback={<TrilhasDaSemana trilhas={trilhas} demanda={demanda} projetos={projetos} />}>
                <TrilhasComConta trilhas={trilhas} demanda={demanda} projetos={projetos} />
              </Suspense>
              {geradoEm && (
                <p className="text-sm text-texto-secundario">
                  Gerada em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(new Date(geradoEm))}.
                </p>
              )}
            </Cartao>
          ) : (
            <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao" role="status">
              Os roadmaps desta semana ainda estão sendo preparados. Volte em breve.
            </p>
          )}
        </section>

        <Aparecer>
          <section
            id="projetos"
            className="flex scroll-mt-6 flex-col items-start gap-4 rounded-[3.5rem_3.5rem_3.5rem_0.75rem] bg-azul-suave p-6 sm:p-12"
          >
            <h2 className="flex flex-wrap items-center gap-3 text-[1.875rem] font-bold">
              Projetos open-source 2027 <SeloNovidades />
            </h2>
            <p>
              Um tema por mês com dados públicos brasileiros. Contribua em engenharia, análise, ciência de
              dados ou IA.
            </p>
            <ul className="flex flex-wrap gap-3">
              {PROJETOS.map((p) => (
                <li className="rounded-3xl bg-white px-5 py-2.5" key={p}>
                  {p} <span className="text-sm text-texto-secundario">(proposta)</span>
                </li>
              ))}
            </ul>
            <a
              className="inline-flex items-center gap-2 rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline"
              href={GITHUB}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Perfil da DSE Academy no GitHub"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              @dseacademy
            </a>
          </section>
        </Aparecer>

        <Aparecer>
          <section id="videos" className="flex scroll-mt-6 flex-col items-start gap-4 rounded-cartao bg-white p-6 shadow-cartao sm:p-10">
            <h2 className="text-[1.875rem] font-bold">Vídeos</h2>
            <p className="text-texto-secundario">
              Palestras e conteúdos da comunidade no canal da DSE no YouTube.
            </p>
            <a
              className="rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline"
              href={YOUTUBE}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver o canal no YouTube
            </a>
          </section>
        </Aparecer>
      </main>
    </>
  );
}
