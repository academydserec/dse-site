import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BotoesDeCompartilhar } from "@/components/botoes-de-compartilhar";
import { Cartao } from "@/components/cartao";
import { Topo } from "@/components/topo";
import { acharEvento, dataDoEvento, EVENTOS, linkDoGoogleAgenda, proximosEventos, ROTULO_DA_MODALIDADE } from "@/lib/eventos";
import { URL_DO_SITE } from "@/lib/site";

export function generateStaticParams() {
  return EVENTOS.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = acharEvento((await params).slug);
  return e ? { title: e.nome, description: e.resumo } : {};
}

async function Detalhe({ slug }: { slug: string }) {
  "use cache";
  const e = acharEvento(slug);
  if (!e) notFound();
  const futuro = proximosEventos(new Date()).some((x) => x.slug === e.slug);
  return (
    <Cartao className="border-t-[6px] border-azul">
      <p className="text-sm font-semibold text-azul">{futuro ? "Próximo evento" : "Edição passada"}</p>
      <h2 className="text-2xl font-bold">{e.nome}</h2>
      <p className="font-semibold">
        {dataDoEvento(e)} · {ROTULO_DA_MODALIDADE[e.modalidade]}
      </p>
      <p>{e.local}</p>
      <p className="text-texto-secundario">{e.resumo}</p>
      <div className="flex flex-wrap gap-3">
        {futuro && (
          <>
            <a className="rounded-full bg-azul px-6 py-3 font-semibold text-white no-underline" href={`/eventos/${e.slug}/calendario.ics`}>
              Baixar arquivo de calendário
            </a>
            <a className="rounded-full border border-azul px-6 py-3 font-semibold no-underline" href={linkDoGoogleAgenda(e, URL_DO_SITE)} target="_blank" rel="noopener noreferrer">
              Adicionar ao Google Agenda
            </a>
          </>
        )}
        {e.links.map((l) => (
          <a key={l.url} className="rounded-full border border-azul px-6 py-3 font-semibold no-underline" href={l.url} target="_blank" rel="noopener noreferrer">
            {l.rotulo}
          </a>
        ))}
      </div>
      <BotoesDeCompartilhar url={`${URL_DO_SITE}/eventos/${e.slug}`} texto={`${e.nome} · ${dataDoEvento(e)}`} />
    </Cartao>
  );
}

export default async function PaginaDoEvento({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!acharEvento(slug)) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-bold leading-[1.1]">Eventos</h1>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-6 px-4 pt-4 pb-16 sm:px-6">
        <Link href="/eventos">Ver todos os eventos</Link>
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Detalhe slug={slug} />
        </Suspense>
      </main>
    </>
  );
}
