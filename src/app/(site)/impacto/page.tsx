import type { Metadata } from "next";
import { Suspense } from "react";
import { NumerosDaDse } from "@/components/impacto/numeros";
import { Topo } from "@/components/topo";

export const metadata: Metadata = {
  title: "A DSE em números",
  description: "Números agregados e anônimos da comunidade DSE: eventos, vagas, trilhas de estudo e projetos.",
};

export default function Impacto() {
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">A DSE em números</h1>
        <p className="max-w-165 text-lg text-azul-gelo">O que a comunidade já fez, em totais.</p>
      </Topo>
      <main className="mx-auto flex max-w-225 flex-col gap-6 px-4 pt-4 pb-16 sm:px-6">
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <NumerosDaDse />
        </Suspense>
        <p className="text-sm text-texto-secundario">
          São apenas totais: nenhum nome, e-mail ou texto de ninguém aparece aqui. Quando há menos de 5 pessoas por trás de um
          número, mostramos &quot;menos de 5&quot; para não identificar ninguém.
        </p>
      </main>
    </>
  );
}
