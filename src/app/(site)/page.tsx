import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Abertura } from "@/components/abertura";
import { Aparecer } from "@/components/aparecer";
import { Onda } from "@/components/onda";
import { SituacaoDaChamada } from "@/components/situacao-da-chamada";
import { Topo } from "@/components/topo";
import { CHAMADA_ATUAL, CHAMADAS } from "@/lib/chamadas";
import {
  COMUNIDADES_PARCEIRAS,
  EMPRESAS_PARCEIRAS,
  FOTOS_DATA_TALKS,
  FUNDADORES,
} from "@/lib/conteudo";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Somos a DSE" };

const { nome: nomeDaChamada, logo: logoDaChamada } = CHAMADAS[CHAMADA_ATUAL];
const botaoPreenchido = "inline-block rounded-full px-7 py-3.5 font-semibold no-underline";
const botaoContorno =
  "inline-block rounded-full border border-azul px-5 py-3 text-sm font-semibold text-azul no-underline";

export default function Inicio() {
  return (
    <>
      <Abertura />
      <Topo corDaOnda="text-white">
        {RECURSOS.call4papers && (
          <Link
            className="rounded-3xl bg-white/12 px-4.5 py-2.5 text-sm text-white no-underline focus-visible:outline-white"
            href="/eventos/call4papers"
          >
            Call4Papers {nomeDaChamada} · envie o seu trabalho
          </Link>
        )}
        <h1 className="max-w-180 text-[clamp(2.4rem,5vw,3.5rem)] font-bold leading-[1.12]">
          Do primeiro passo à liderança em dados
        </h1>
        <p className="max-w-165 text-xl text-azul-gelo">
          A comunidade que guia iniciantes e impulsiona profissionais sênior, equilibrando
          fundamentos, desafios avançados e oportunidades de liderança na área de dados.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link className={`${botaoPreenchido} bg-white text-marinho`} href="/#comunidade">
            Conheça a DSE
          </Link>
          <Link
            className={`${botaoPreenchido} border border-azul-claro text-white focus-visible:outline-white`}
            href="/#eventos"
          >
            Ver eventos
          </Link>
        </div>
        <p className="text-sm text-azul-claro">Comunidade educacional de dados · Recife</p>
      </Topo>

      <section id="comunidade" className="scroll-mt-4 bg-white">
        <div className="mx-auto flex max-w-280 flex-wrap items-center gap-12 px-6 pb-18 pt-10">
          <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-4.5">
            <h2 className="text-[2.125rem] font-bold">O que é a DSE</h2>
            <p className="text-[1.0625rem]">
              Uma comunidade educacional de dados, nascida em Recife, que reúne pessoas de todos
              os níveis em eventos, conteúdos, cursos e projetos.
            </p>
            <div className="flex flex-col gap-1.5 rounded-[2rem] bg-azul-suave px-7 py-6">
              <h3 className="text-xl font-bold">Propósito</h3>
              <p className="text-marinho/90">
                Tornar a evolução em dados colaborativa, prática e completa, para todos os
                níveis.
              </p>
            </div>
          </div>
          <div className="fundo-marca flex min-w-0 flex-[1_1_30rem] flex-col gap-4.5 rounded-[3.5rem_3.5rem_3.5rem_0.75rem] p-7 text-white sm:p-13">
            <h2 className="text-[1.625rem] font-bold">Manifesto</h2>
            <p className="text-lg">
              Na DSE, independente do seu nível na área de dados, cada pessoa encontra um novo
              caminho para trilhar. Iniciantes ganham clareza para começar sem se perder em
              excesso de informação, e profissionais sênior encontram espaço para se desafiar,
              fortalecer sua influência e liderar.
            </p>
            <p className="text-azul-gelo">
              Somos uma comunidade feita de trocas: quem chega aprende, quem já atua expande
              seus horizontes. Nosso compromisso é simples: tornar a evolução em dados
              colaborativa, prática e completa, para todos os níveis.
            </p>
          </div>
        </div>

        <div className="mx-auto flex max-w-280 flex-col gap-8 px-6 pb-14">
          <h2 className="text-center text-[2.125rem] font-bold">Founders</h2>
          <ul className="flex flex-wrap justify-center gap-8">
            {FUNDADORES.map((f, i) => (
              <Aparecer
                como="li"
                atraso={i * 120}
                className="flex w-60 flex-col items-center gap-2.5 text-center"
                key={f.nome}
              >
                {f.foto ? (
                  <Image
                    className="size-36 rounded-full border-[6px] border-white bg-azul-suave object-cover shadow-[0_0_0_2px_#b4c3f2] motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-105"
                    src={f.foto}
                    alt={`Foto de ${f.nome}`}
                    width={288}
                    height={288}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex size-36 items-center justify-center rounded-full border-[6px] border-white bg-azul-suave font-titulo text-[2.5rem] font-bold text-azul shadow-[0_0_0_2px_#b4c3f2]"
                  >
                    {f.nome[0]}
                  </div>
                )}
                <p className="mt-2 font-semibold">{f.nome}</p>
                {f.papel && <p className="text-sm text-texto-secundario">{f.papel}</p>}
                <div className="flex flex-wrap justify-center gap-2">
                  {f.linkedin && (
                    <a
                      className={botaoContorno}
                      href={f.linkedin}
                      rel="noopener noreferrer"
                      aria-label={`LinkedIn de ${f.nome}`}
                    >
                      LinkedIn
                    </a>
                  )}
                  {f.github && (
                    <a
                      className={botaoContorno}
                      href={f.github}
                      rel="noopener noreferrer"
                      aria-label={`GitHub de ${f.nome}`}
                    >
                      GitHub
                    </a>
                  )}
                </div>
              </Aparecer>
            ))}
          </ul>
        </div>
      </section>

      <Onda className="bg-white text-fundo" invertida />

      <section id="eventos" className="mx-auto flex max-w-225 scroll-mt-4 flex-col gap-8 px-6 pb-16 pt-4 sm:pt-8">
        <h2 className="text-center text-[2.125rem] font-bold">Eventos</h2>

        {RECURSOS.call4papers && (
          <Aparecer atraso={0}>
          <div className="lift flex flex-wrap items-center gap-7 rounded-[2.5rem] bg-white p-8 shadow-cartao">
            <div className="anel-pulsante flex size-28 shrink-0 items-center justify-center rounded-full bg-azul-suave">
              <Image
                className="h-auto w-16"
                src={logoDaChamada.src}
                alt={logoDaChamada.alt}
                width={logoDaChamada.largura}
                height={logoDaChamada.altura}
              />
            </div>
            <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-2.5">
              <p className="rounded-full bg-azul-suave px-3.5 py-1 text-[0.8125rem] font-semibold text-azul">
                Chamada de trabalhos
              </p>
              <h3 className="text-2xl font-bold leading-snug">Call4Papers {nomeDaChamada}</h3>
              <p className="text-texto-secundario">
                Envie o seu trabalho para o {nomeDaChamada}: por extenso ou como link para um documento.
              </p>
              <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
                <SituacaoDaChamada />
              </Suspense>
              <Link
                className="mt-2 inline-block rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline"
                href="/eventos/call4papers"
              >
                Ver a chamada
              </Link>
            </div>
          </div>
          </Aparecer>
        )}

        <Aparecer atraso={130}>
        <div className="lift flex flex-wrap items-center gap-7 rounded-[2.5rem] bg-white p-8 shadow-cartao">
          <div className="anel-pulsante flex size-28 shrink-0 items-center justify-center rounded-full bg-azul-suave text-azul">
            <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </div>
          <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-2.5">
            <p className="rounded-full bg-azul-suave px-3.5 py-1 text-[0.8125rem] font-semibold text-azul">
              Eventos remotos
            </p>
            <h3 className="text-2xl font-bold leading-snug">Spotlight DSE</h3>
            <p className="text-texto-secundario">
              Proponha um tema ou uma palestra para os eventos remotos da comunidade.
            </p>
            <Link
              className="mt-2 inline-block rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline"
              href="/spotlight"
            >
              Quero palestrar
            </Link>
          </div>
        </div>
        </Aparecer>

        <Aparecer atraso={260}>
        <div className="flex flex-wrap items-center gap-7 px-8">
          <div className="flex w-28 shrink-0 justify-center">
            <div className="flex size-18 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#6c769e] leading-tight">
              <span className="text-xl font-semibold">28</span>
              <span className="text-xs">nov</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-1.5">
            <p className="text-sm font-semibold text-texto-secundario">
              Edição passada · 28 nov 2026 · presencial
            </p>
            <h3 className="text-[1.3125rem] font-bold">
              IA na Prática: do zero ao seu primeiro assistente inteligente
            </h3>
            <p className="text-texto-secundario">OCCA – Hub de Inovação, Olinda/PE</p>
            <a
              className={`${botaoContorno} mt-1`}
              href="https://www.even3.com.br/ia-na-pratica-do-zero-ao-seu-primeiro-assistente-inteligente-798511/"
              rel="noopener noreferrer"
            >
              Ver página na Even3
            </a>
          </div>
        </div>
        </Aparecer>

        <Aparecer atraso={390}>
        <div className="flex flex-wrap items-center gap-7 px-8">
          <div className="flex w-28 shrink-0 justify-center">
            <div className="flex size-18 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#6c769e] leading-tight">
              <span className="text-xl font-semibold">22</span>
              <span className="text-xs">ago</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-1.5">
            <p className="text-sm font-semibold text-texto-secundario">
              Edição passada · 22 ago 2026
            </p>
            <h3 className="text-[1.3125rem] font-bold">DSE Data Talks</h3>
            <p className="text-texto-secundario">
              Palestras e painéis sobre dados, analytics e IA, em Recife.
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              <a
                className={botaoContorno}
                href="https://drive.google.com/drive/folders/1aKUwsI6tQmDqE8Kov_8q7qozL_V84bj7?usp=sharing"
                rel="noopener noreferrer"
              >
                Ver todas as fotos
              </a>
              <a
                className={botaoContorno}
                href="https://www.sympla.com.br/evento/dse-data-talks/3446996"
                rel="noopener noreferrer"
              >
                Ver evento no Sympla
              </a>
            </div>
          </div>
        </div>
        </Aparecer>

        <div className="flex flex-col gap-2">
          <Aparecer className="overflow-hidden rounded-[1.75rem] shadow-cartao">
            <Image
              className="h-auto w-full motion-safe:transition-transform motion-safe:duration-700 motion-safe:hover:scale-[1.03]"
              src="/fotos/data-talks-grupo.jpg"
              alt="Foto em grupo atrás das letras Data Talks"
              width={1600}
              height={667}
            />
          </Aparecer>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {FOTOS_DATA_TALKS.map((f, i) => (
              <Aparecer
                atraso={i * 140}
                className="overflow-hidden rounded-2xl shadow-cartao last:col-span-2 sm:last:col-span-1"
                key={f.src}
              >
                <Image
                  className="h-auto w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-110"
                  src={f.src}
                  alt={f.alt}
                  width={640}
                  height={480}
                />
              </Aparecer>
            ))}
          </div>
        </div>
      </section>

      <section
        id="parceiros"
        className="mx-auto w-[calc(100%-2rem)] max-w-280 scroll-mt-4 rounded-[3.5rem] bg-azul-suave"
      >
        <div className="flex flex-col items-center gap-6 px-6 py-14">
          <h2 className="text-center text-[1.875rem] font-bold">Comunidades parceiras</h2>
          <ul className="flex w-full flex-wrap justify-center gap-3.5">
            {COMUNIDADES_PARCEIRAS.map((c, i) => (
              <Aparecer como="li" atraso={i * 130} className="flex w-55 max-w-full" key={c.nome}>
                <a
                  className="lift flex flex-1 flex-col items-center gap-2 rounded-[2rem] bg-white px-4 py-6 text-center text-marinho no-underline shadow-cartao"
                  href={c.url}
                  rel="noopener noreferrer"
                >
                  <Image
                    className="size-18 rounded-full object-cover"
                    src={c.logo}
                    alt=""
                    width={144}
                    height={144}
                  />
                  <span className="font-semibold">{c.nome}</span>
                  <span className="text-sm text-texto-secundario">{c.usuario}</span>
                </a>
              </Aparecer>
            ))}
          </ul>

          <h2 className="mt-6 text-center text-[1.875rem] font-bold">Empresas parceiras</h2>
          <ul className="flex flex-wrap justify-center gap-3.5">
            {EMPRESAS_PARCEIRAS.map((e, i) => (
              <Aparecer como="li" atraso={i * 80} key={e.nome}>
                {e.url ? (
                  <a
                    className="lift block rounded-full bg-white px-7 py-4 font-semibold text-marinho no-underline shadow-cartao"
                    href={e.url}
                    rel="noopener noreferrer"
                  >
                    {e.nome}
                  </a>
                ) : (
                  <span className="block rounded-full bg-white px-7 py-4 font-semibold shadow-cartao">
                    {e.nome}
                  </span>
                )}
              </Aparecer>
            ))}
          </ul>

          <p className="mt-4 text-center">Sua organização quer apoiar a comunidade?</p>
          <Link
            className="inline-block rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline"
            href="/parcerias"
          >
            Seja parceiro
          </Link>
        </div>
      </section>
    </>
  );
}
