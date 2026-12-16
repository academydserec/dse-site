import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { moderarVisibilidade } from "@/app/(site)/forum/acoes";
import { Topo } from "@/components/topo";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { denunciasAbertas } from "@/lib/forum/banco";
import { ehModerador } from "@/lib/forum/regras";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Moderação do fórum", robots: { index: false } };

async function Fila() {
  const pessoa = await usuarioAtual();
  // Para quem não é moderadora, a página não existe
  if (!pessoa || !ehModerador(pessoa.email)) notFound();
  const denuncias = await denunciasAbertas(getDb());
  if (denuncias.length === 0) return <p className="text-texto-secundario">Nenhuma denúncia em aberto.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {denuncias.map((d) => {
        const oculta = d.respostaId ? Boolean(d.respostaOculta) : d.topicoOculto;
        return (
          <li key={d.id} className="flex flex-col gap-2 rounded-3xl bg-white p-5 shadow-cartao">
            <p className="text-sm text-texto-secundario">
              {d.respostaId ? "Resposta" : "Tópico"} em <Link href={`/forum/${d.topicoId}`}>{d.titulo}</Link>
              {oculta && " · já oculta"}
            </p>
            <p className="wrap-anywhere whitespace-pre-wrap">{d.respostaId ? d.corpoDaResposta : d.corpoDoTopico}</p>
            <p className="text-sm">
              <strong>Motivo da denúncia:</strong> {d.motivo}
            </p>
            <div className="flex flex-wrap gap-3">
              <form action={moderarVisibilidade.bind(null, d.topicoId, d.respostaId, true)}>
                <button className="cursor-pointer rounded-full bg-azul px-5 py-2 font-semibold text-white">Ocultar mensagem</button>
              </form>
              <form action={moderarVisibilidade.bind(null, d.topicoId, d.respostaId, false)}>
                <button className="cursor-pointer rounded-full border border-azul px-5 py-2 font-semibold">Manter no ar</button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Moderacao() {
  if (!RECURSOS.forum) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-bold leading-[1.1]">Moderação do fórum</h1>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-5 px-4 pt-4 pb-16 sm:px-6">
        <Link href="/forum">Voltar ao fórum</Link>
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Fila />
        </Suspense>
      </main>
    </>
  );
}
