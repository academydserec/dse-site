import type { Metadata } from "next";
import { Suspense } from "react";
import { Cartao } from "@/components/cartao";
import { FormularioCall4Papers } from "@/components/formulario-call4papers";
import { SituacaoDaChamada } from "@/components/situacao-da-chamada";
import { Topo } from "@/components/topo";
import { CHAMADA_ATUAL, CHAMADAS } from "@/lib/chamadas";

export const metadata: Metadata = { title: "Call4Papers" };

const { nome } = CHAMADAS[CHAMADA_ATUAL];

export default function Call4Papers() {
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,2.6rem)] font-bold">Call4Papers {nome}</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Envie o seu trabalho para o {nome}: por extenso ou como link para um documento.
        </p>
      </Topo>
      <main className="mx-auto max-w-200 px-6 pt-4">
        <Cartao>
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
