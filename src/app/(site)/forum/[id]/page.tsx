import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { moderarAutor, moderarTrancamento, moderarVisibilidade } from "@/app/(site)/forum/acoes";
import { Cartao } from "@/components/cartao";
import { Denunciar, FormularioDeResposta } from "@/components/forum/formularios";
import { Participar } from "@/components/forum/participar";
import { Topo } from "@/components/topo";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { lerTopico } from "@/lib/forum/banco";
import { CATEGORIAS, ehId, ehModerador, type Categoria } from "@/lib/forum/regras";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Tópico do fórum" };

const data = (d: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Recife" }).format(d);
const botaoMod = "cursor-pointer rounded-full border border-amber-700 px-3 py-1 text-sm font-semibold text-amber-800";

function Mensagem({ autor, quando, corpo, oculto, children }: { autor: string | null; quando: Date; corpo: string; oculto: boolean; children?: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-2 rounded-3xl p-5 shadow-cartao ${oculto ? "bg-amber-50" : "bg-white"}`}>
      <p className="text-sm text-texto-secundario">
        <strong>{autor ?? "Usuário removido"}</strong> · {data(quando)}
        {oculto && " · oculta (só a moderação vê)"}
      </p>
      {/* Texto puro: nada do que as pessoas escrevem vira HTML ou link */}
      <p className="wrap-anywhere whitespace-pre-wrap">{corpo}</p>
      {children}
    </div>
  );
}

async function Topico({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ehId(id)) notFound();
  const pessoa = await usuarioAtual();
  const moderacao = Boolean(pessoa && ehModerador(pessoa.email));
  const lido = await lerTopico(getDb(), id, moderacao);
  if (!lido) notFound();
  const { topico, respostas } = lido;

  const ferramentas = (respostaId: string | null, oculto: boolean, autorId: string | null) =>
    moderacao && (
      <div className="flex flex-wrap gap-2">
        <form action={moderarVisibilidade.bind(null, topico.id, respostaId, !oculto)}>
          <button className={botaoMod}>{oculto ? "Restaurar" : "Ocultar"}</button>
        </form>
        {autorId && (
          <>
            <form action={moderarAutor.bind(null, autorId, true)}>
              <button className={botaoMod}>Bloquear quem escreveu</button>
            </form>
            <form action={moderarAutor.bind(null, autorId, false)}>
              <button className={botaoMod}>Desbloquear</button>
            </form>
          </>
        )}
      </div>
    );

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-azul">{CATEGORIAS[topico.categoria as Categoria] ?? "Fórum"}</p>
        <h2 className="text-[1.75rem] font-bold wrap-anywhere">{topico.titulo}</h2>
      </div>
      <Mensagem autor={topico.autor} quando={topico.criadoEm} corpo={topico.corpo} oculto={topico.oculto}>
        {pessoa && pessoa.id !== topico.autorId && <Denunciar topicoId={topico.id} />}
        {ferramentas(null, topico.oculto, topico.autorId)}
        {moderacao && (
          <form action={moderarTrancamento.bind(null, topico.id, !topico.trancado)}>
            <button className={botaoMod}>{topico.trancado ? "Reabrir respostas" : "Trancar respostas"}</button>
          </form>
        )}
      </Mensagem>

      <h3 className="text-xl font-bold">
        {respostas.length} {respostas.length === 1 ? "resposta" : "respostas"}
      </h3>
      <ol className="flex flex-col gap-3">
        {respostas.map((r) => (
          <li key={r.id}>
            <Mensagem autor={r.autor} quando={r.criadoEm} corpo={r.corpo} oculto={r.oculto}>
              {pessoa && pessoa.id !== r.autorId && <Denunciar topicoId={topico.id} respostaId={r.id} />}
              {ferramentas(r.id, r.oculto, r.autorId)}
            </Mensagem>
          </li>
        ))}
      </ol>

      <Cartao>
        {topico.trancado ? (
          <p>Este tópico está trancado e não aceita novas respostas.</p>
        ) : (
          <Participar retorno="/forum">
            <FormularioDeResposta topicoId={topico.id} />
          </Participar>
        )}
      </Cartao>
    </>
  );
}

export default function PaginaDoTopico({ params }: { params: Promise<{ id: string }> }) {
  if (!RECURSOS.forum) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-bold leading-[1.1]">Fórum da comunidade</h1>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-5 px-4 pt-4 pb-16 sm:px-6">
        <Link href="/forum">Voltar para os tópicos</Link>
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Topico params={params} />
        </Suspense>
      </main>
    </>
  );
}
