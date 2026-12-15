import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cartao } from "@/components/cartao";
import { FormularioSpotlight } from "@/components/formulario-spotlight";
import { Topo } from "@/components/topo";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Spotlight" };

export default function Spotlight() {
  if (!RECURSOS.spotlight) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,2.6rem)] font-bold">Spotlight DSE</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Proponha um tema ou uma palestra para os eventos remotos da comunidade.
        </p>
      </Topo>
      <main className="mx-auto max-w-200 px-4 pt-4 sm:px-6">
        <Cartao>
          <FormularioSpotlight />
        </Cartao>
      </main>
    </>
  );
}
