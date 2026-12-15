import Image from "next/image";
import { NadadeiraNaOnda } from "@/components/nadadeira-na-onda";
import { Onda } from "@/components/onda";
import { LINKS_DA_COMUNIDADE } from "@/lib/conteudo";

export function Rodape() {
  return (
    <div className="mt-12">
      <div className="relative">
        <Onda className="text-marinho" />
        <NadadeiraNaOnda
          onda="principal"
          caixa="inset-x-0 top-0 h-[72px]"
          className="text-marinho"
          largura={56}
          altura={43}
          movimento={{
            tipo: "vaiEVem",
            ancora: 0.5,
            distancia: 110,
            distanciaCurta: 24,
            periodoMs: 22000,
          }}
        />
      </div>
      <footer className="bg-linear-to-b from-marinho to-azul text-azul-gelo">
        <div className="mx-auto flex max-w-280 flex-col items-center gap-6 px-6 pb-12 pt-6 text-center">
          <Image
            className="h-auto w-58 max-w-full"
            src="/brand/dse-logo.png"
            unoptimized
            alt="DSE — Data Science Engineering Community"
            width={1642}
            height={271}
          />
          <p className="font-semibold">Links da comunidade</p>
          <ul className="flex flex-wrap justify-center gap-3">
            {LINKS_DA_COMUNIDADE.map((l) => (
              <li key={l.nome}>
                <a
                  className="inline-block rounded-full border border-white/35 px-5 py-2.5 font-semibold text-white no-underline focus-visible:outline-white"
                  href={l.url}
                  rel="noopener noreferrer"
                >
                  {l.nome}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
