import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cartao } from "@/components/cartao";
import { Topo } from "@/components/topo";

export const metadata: Metadata = { title: "Resumo semanal", robots: { index: false } };

async function Mensagem({ busca }: { busca: Promise<{ erro?: string }> }) {
  const { erro } = await busca;
  return erro ? (
    <p>Esse link de cancelamento não é válido. Você pode desligar o resumo no seu perfil.</p>
  ) : (
    <p>Pronto, você não vai mais receber o resumo semanal de vagas. Se mudar de ideia, é só ligar de novo no seu perfil.</p>
  );
}

export default function Cancelado({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Resumo semanal</h1>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-8 px-4 pt-4 pb-16 sm:px-6">
        <Cartao>
          <Suspense fallback={<p>Carregando...</p>}>
            <Mensagem busca={searchParams} />
          </Suspense>
          <Link href="/conta">Ir para o meu perfil</Link>
        </Cartao>
      </main>
    </>
  );
}
