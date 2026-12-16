import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Cartao } from "@/components/cartao";
import { Topo } from "@/components/topo";
import { usuarioAtual } from "@/lib/conta/atual";
import { caminhoSeguro } from "@/lib/conta/google";
import { AVISO_DO_PERFIL } from "@/lib/conta/usuarios";
import { RECURSOS } from "@/lib/recursos";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const ERROS: Record<string, string> = {
  indisponivel: "O login com Google ainda não está disponível. Tente novamente mais tarde.",
  cancelado: "Você cancelou o login. Se quiser, tente de novo.",
  consentimento: "Para criar o seu perfil, marque a autorização abaixo e entre de novo.",
  falha: "Não foi possível entrar agora. Tente novamente.",
  limite: "Muitas tentativas por agora. Tente novamente mais tarde.",
};

async function Formulario({ params }: { params: Promise<{ erro?: string; retorno?: string }> }) {
  const { erro, retorno: bruto } = await params;
  const retorno = caminhoSeguro(bruto);
  if (await usuarioAtual()) redirect(retorno);

  return (
    <Cartao className="border-t-[6px] border-azul">
      <h2 className="text-2xl font-bold">Entrar com a sua conta Google</h2>
      <p className="text-texto-secundario">
        O perfil permite salvar as vagas em que você quer se candidatar, informar o seu nível e as suas ferramentas
        para ver o match com cada vaga e seguir trilhas de estudo marcando o seu progresso.
      </p>
      {erro && ERROS[erro] && (
        <p className="rounded-2xl bg-red-50 p-4 text-red-800" role="alert">
          {ERROS[erro]}
        </p>
      )}
      <form className="flex w-full flex-col gap-4" method="get" action="/api/conta/google/entrar">
        <input type="hidden" name="retorno" value={retorno} />
        <label className="flex items-start gap-3">
          <input className="mt-1 size-4 shrink-0" type="checkbox" name="aceito" />
          <span>{AVISO_DO_PERFIL.texto}</span>
        </label>
        <p className="text-sm text-texto-secundario">
          Só pedimos o seu nome e o seu e-mail ao Google, nunca a sua senha. A autorização é necessária para criar o
          perfil; quem já tem perfil pode entrar sem marcar de novo.
        </p>
        <button
          type="submit"
          className="cursor-pointer self-start rounded-full bg-azul px-6 py-3 font-semibold text-white"
        >
          Entrar com Google
        </button>
      </form>
    </Cartao>
  );
}

export default function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string; retorno?: string }> }) {
  if (!RECURSOS.academy) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Entrar na Academy</h1>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-8 px-4 pt-4 pb-16 sm:px-6">
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Formulario params={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
