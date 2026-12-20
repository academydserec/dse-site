import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Suspense } from "react";
import { Aparecer } from "@/components/aparecer";
import { Cartao } from "@/components/cartao";
import { FormularioCall4Papers } from "@/components/formulario-call4papers";
import { SituacaoDaChamada } from "@/components/situacao-da-chamada";
import { Topo } from "@/components/topo";
import { CHAMADA_ATUAL, CHAMADAS } from "@/lib/chamadas";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Call4Papers" };

const { nome, logo, prazoFinal } = CHAMADAS[CHAMADA_ATUAL];

const prazo = prazoFinal
  ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(
      new Date(prazoFinal),
    )
  : null;

const PASSOS = [
  {
    titulo: "Seus dados",
    texto: "Nome, e-mail, telefone e, se quiser, o seu LinkedIn e o seu GitHub.",
  },
  {
    titulo: "Seu trabalho",
    texto: "Dê um título e escreva o resumo aqui, ou envie o link do documento completo com o acesso liberado.",
  },
  {
    titulo: "Autorizações",
    texto: "Confirme a idade, autorize o uso dos dados e do texto e conclua a verificação.",
  },
];

export default function Call4Papers() {
  if (!RECURSOS.call4papers) notFound();
  return (
    <>
      <Topo>
        <div className="relative w-full">
          {/* Elefante em marca d'água, só em telas largas */}
          <Image
            aria-hidden="true"
            alt=""
            className="pointer-events-none absolute -top-6 right-0 hidden h-auto w-60 opacity-[0.14] md:block"
            src={logo.src}
            width={logo.largura}
            height={logo.altura}
          />
          <div className="relative flex flex-col items-start gap-5">
            <p className="rounded-full bg-white/12 px-4 py-2 text-sm font-semibold">
              Chamada de trabalhos · {nome}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <span className="flex size-24 shrink-0 items-center justify-center rounded-full bg-white shadow-cartao ring-4 ring-postgres/60">
                <Image
                  className="h-auto w-14"
                  src={logo.src}
                  alt={logo.alt}
                  width={logo.largura}
                  height={logo.altura}
                  priority
                />
              </span>
              <h1 className="max-w-150 text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">
                Call4Papers {nome}
              </h1>
            </div>
            <p className="max-w-165 text-lg text-azul-gelo">
              Tem um trabalho sobre PostgreSQL para compartilhar? Envie o seu texto por extenso ou
              o link de um documento para a DSE.
            </p>
            {prazo && (
              <p className="flex items-center gap-3 rounded-2xl border border-white/25 bg-white/10 px-5 py-3">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-azul-claro" />
                <span>
                  Submissões até <strong>{prazo}</strong>
                </span>
              </p>
            )}
          </div>
        </div>
      </Topo>

      <main className="mx-auto flex max-w-200 flex-col gap-8 px-4 pt-4 sm:px-6">
        <ol className="grid gap-4 sm:grid-cols-3">
          {PASSOS.map((p, i) => (
            <Aparecer como="li" atraso={i * 120} key={p.titulo} className="flex">
              <div className="flex flex-1 flex-col gap-2 rounded-[1.75rem] bg-white p-5 shadow-cartao">
                <span className="flex size-9 items-center justify-center rounded-full bg-postgres font-titulo font-bold text-white">
                  {i + 1}
                </span>
                <h2 className="text-lg font-bold">{p.titulo}</h2>
                <p className="text-sm text-texto-secundario">{p.texto}</p>
              </div>
            </Aparecer>
          ))}
        </ol>

        <Cartao className="border-t-[6px] border-postgres">
          <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
            <SituacaoDaChamada>
              <FormularioCall4Papers />
            </SituacaoDaChamada>
          </Suspense>
        </Cartao>
      </main>
    </>
  );
}
