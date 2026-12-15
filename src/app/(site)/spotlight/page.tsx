import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Aparecer } from "@/components/aparecer";
import { Cartao } from "@/components/cartao";
import { FormularioSpotlight } from "@/components/formulario-spotlight";
import { Topo } from "@/components/topo";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = {
  title: "Spotlight",
  description: "Proponha um tema ou uma palestra para os eventos remotos da DSE.",
};

const PASSOS = [
  { titulo: "Sobre você", texto: "Nome, e-mail, nível na área e, se quiser, LinkedIn e cidade." },
  {
    titulo: "Sua proposta",
    texto: "Escolha se quer palestrar ou sugerir um tema, a área, o título e o resumo.",
  },
  {
    titulo: "Autorizações",
    texto: "Confirme a idade, autorize o uso dos dados e conclua a verificação.",
  },
];

export default function Spotlight() {
  if (!RECURSOS.spotlight) notFound();
  return (
    <>
      <Topo>
        <p className="rounded-full bg-white/12 px-4 py-2 text-sm font-semibold">
          Eventos remotos · propostas abertas
        </p>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Spotlight DSE</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Proponha um tema ou uma palestra para os eventos remotos da comunidade. Vale para a
          primeira apresentação e para quem já tem experiência.
        </p>
      </Topo>

      <main className="mx-auto flex max-w-200 flex-col gap-8 px-4 pt-4 sm:px-6">
        <ol className="grid gap-4 sm:grid-cols-3">
          {PASSOS.map((p, i) => (
            <Aparecer como="li" atraso={i * 120} key={p.titulo} className="flex">
              <div className="flex flex-1 flex-col gap-2 rounded-[1.75rem] bg-white p-5 shadow-cartao">
                <span className="flex size-9 items-center justify-center rounded-full bg-azul font-titulo font-bold text-white">
                  {i + 1}
                </span>
                <h2 className="text-lg font-bold">{p.titulo}</h2>
                <p className="text-sm text-texto-secundario">{p.texto}</p>
              </div>
            </Aparecer>
          ))}
        </ol>

        <Cartao className="border-t-[6px] border-azul">
          <FormularioSpotlight />
        </Cartao>
      </main>
    </>
  );
}
