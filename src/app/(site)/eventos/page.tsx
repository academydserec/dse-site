import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cartao } from "@/components/cartao";
import { CartaoDoPassado, CartaoDoProximo } from "@/components/eventos/cartoes";
import { Topo } from "@/components/topo";
import { eventosPassados, proximosEventos } from "@/lib/eventos";

export const metadata: Metadata = { title: "Eventos", description: "Próximos eventos e edições passadas da comunidade DSE." };

async function Lista() {
  "use cache";
  const agora = new Date();
  const proximos = proximosEventos(agora);
  const passados = eventosPassados(agora);
  return (
    <>
      <section className="flex flex-col gap-5" aria-labelledby="proximos">
        <h2 id="proximos" className="text-[1.75rem] font-bold">
          Próximos eventos
        </h2>
        {proximos.length > 0 ? (
          proximos.map((e) => <CartaoDoProximo key={e.slug} e={e} />)
        ) : (
          <Cartao>
            <p>Ainda não temos um próximo evento marcado. Acompanhe a DSE nas redes ou proponha uma palestra.</p>
            <Link className="rounded-full bg-azul px-6 py-3 font-semibold text-white no-underline" href="/spotlight">
              Quero palestrar
            </Link>
          </Cartao>
        )}
      </section>
      {passados.length > 0 && (
        <section className="flex flex-col gap-5" aria-labelledby="passados">
          <h2 id="passados" className="text-[1.75rem] font-bold">
            Edições passadas
          </h2>
          {passados.map((e) => (
            <CartaoDoPassado key={e.slug} e={e} />
          ))}
        </section>
      )}
    </>
  );
}

export default function Eventos() {
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Eventos</h1>
        <p className="max-w-165 text-lg text-azul-gelo">Encontros presenciais e remotos da comunidade de dados de Recife.</p>
      </Topo>
      <main className="mx-auto flex max-w-225 flex-col gap-10 px-4 pt-4 pb-16 sm:px-6">
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Lista />
        </Suspense>
      </main>
    </>
  );
}
