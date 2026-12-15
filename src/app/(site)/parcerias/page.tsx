import type { Metadata } from "next";
import { Cartao } from "@/components/cartao";
import { FormularioParceria } from "@/components/formulario-parceria";
import { Topo } from "@/components/topo";

export const metadata: Metadata = { title: "Seja parceiro" };

export default function Parcerias() {
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,2.6rem)] font-bold">Seja parceiro da DSE</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Sua organização quer apoiar a comunidade? Conte para a gente e entraremos em contato.
        </p>
      </Topo>
      <main className="mx-auto max-w-200 px-4 pt-4 sm:px-6">
        <Cartao>
          <FormularioParceria />
        </Cartao>
      </main>
    </>
  );
}
