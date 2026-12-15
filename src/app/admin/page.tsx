import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Painel } from "@/components/admin/painel";
import { getDb } from "@/db";
import { exigirAdmin } from "@/lib/admin/acesso";
import { contarPorStatus, ROTULOS_DE_STATUS, STATUS } from "@/lib/admin/submissoes";
import { CHAMADA_ATUAL, CHAMADAS } from "@/lib/chamadas";
import { RECURSOS } from "@/lib/recursos";

const data = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

async function Resumo() {
  const usuario = await exigirAdmin();
  const { porStatus, total } = await contarPorStatus(getDb());
  const chamada = CHAMADAS[CHAMADA_ATUAL];

  return (
    <Painel usuario={usuario} titulo="Painel">
      <section aria-labelledby="chamada" className="mb-8 rounded-[2rem] bg-white p-6 shadow-cartao">
        <h2 className="text-lg font-bold" id="chamada">
          Call4Papers {chamada.nome}
        </h2>
        <p className="text-texto-secundario">
          {chamada.prazoFinal ? `Submissões até ${data(chamada.prazoFinal)}.` : "Prazo ainda não definido."}
        </p>
      </section>

      <ul className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <li className="rounded-[1.75rem] bg-azul p-5 text-white shadow-cartao">
          <Link className="block text-white no-underline" href="/admin/submissoes">
            <span className="block text-4xl font-bold">{total}</span>
            <span className="text-sm">Submissões no total</span>
          </Link>
        </li>
        {STATUS.map((status) => (
          <li className="rounded-[1.75rem] bg-white p-5 shadow-cartao" key={status}>
            <Link className="block text-marinho no-underline" href={`/admin/submissoes?status=${status}`}>
              <span className="block text-4xl font-bold">{porStatus[status]}</span>
              <span className="text-sm text-texto-secundario">{ROTULOS_DE_STATUS[status]}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Link
          className="rounded-full bg-azul px-6 py-3 font-semibold text-white no-underline"
          href="/admin/submissoes"
        >
          Ver submissões
        </Link>
        {/* É um download (rota de arquivo), não uma página: o <a> comum é o certo */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          className="rounded-full border border-azul px-6 py-3 font-semibold text-azul no-underline"
          href="/admin/submissoes/exportar"
        >
          Baixar CSV
        </a>
      </div>
      <p className="mt-8 max-w-2xl text-sm text-texto-secundario">
        Os pedidos de parceria não ficam aqui: chegam por e-mail. Os dados desta área são pessoais; use-os só
        para avaliar as submissões e não compartilhe a planilha exportada.
      </p>
    </Painel>
  );
}

export default function Admin() {
  if (!RECURSOS.admin) notFound();
  return (
    <Suspense fallback={<p className="p-8 text-texto-secundario">Carregando...</p>}>
      <Resumo />
    </Suspense>
  );
}
