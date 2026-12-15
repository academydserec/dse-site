import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EtiquetaDeStatus } from "@/components/admin/etiqueta-de-status";
import { Painel } from "@/components/admin/painel";
import { getDb } from "@/db";
import { exigirAdmin } from "@/lib/admin/acesso";
import { ehStatus, listarSubmissoes, ROTULOS_DE_STATUS, STATUS } from "@/lib/admin/submissoes";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Submissões" };

type Busca = Promise<{ status?: string; q?: string; pagina?: string }>;

const dataHora = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(d);

async function Lista({ buscaDaUrl }: { buscaDaUrl: Busca }) {
  const usuario = await exigirAdmin();
  const { status: statusDaUrl, q, pagina } = await buscaDaUrl;
  const status = ehStatus(statusDaUrl) ? statusDaUrl : undefined;
  const resultado = await listarSubmissoes(getDb(), { status, busca: q, pagina: Number(pagina) });

  const endereco = (p: number) => {
    const parametros = new URLSearchParams();
    if (status) parametros.set("status", status);
    if (q) parametros.set("q", q);
    if (p > 1) parametros.set("pagina", String(p));
    const texto = parametros.toString();
    return `/admin/submissoes${texto ? `?${texto}` : ""}`;
  };
  const botao = "rounded-full border border-azul px-4 py-2 text-sm font-semibold text-azul no-underline";

  return (
    <Painel usuario={usuario} titulo="Submissões">
      <form className="mb-6 flex flex-wrap items-end gap-3" method="get">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar
          <input
            className="w-64 max-w-full rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Nome, e-mail ou título"
            maxLength={100}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Status
          <select
            className="rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal"
            name="status"
            defaultValue={status ?? ""}
          >
            <option value="">Todos</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {ROTULOS_DE_STATUS[s]}
              </option>
            ))}
          </select>
        </label>
        <button className="cursor-pointer rounded-full bg-azul px-5 py-2.5 font-semibold text-white" type="submit">
          Filtrar
        </button>
        {(status || q) && (
          <Link className={botao} href="/admin/submissoes">
            Limpar
          </Link>
        )}
      </form>

      <p className="mb-3 text-sm text-texto-secundario" aria-live="polite">
        {resultado.total} {resultado.total === 1 ? "submissão" : "submissões"}
      </p>

      {resultado.itens.length === 0 ? (
        <p className="rounded-[1.75rem] bg-white p-8 text-center text-texto-secundario shadow-cartao">
          Nenhuma submissão encontrada.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[1.75rem] bg-white shadow-cartao">
          <table className="w-full min-w-176 text-left text-sm">
            <thead className="border-b border-azul-suave text-texto-secundario">
              <tr>
                <th className="px-4 py-3 font-semibold" scope="col">Recebida em</th>
                <th className="px-4 py-3 font-semibold" scope="col">Nome</th>
                <th className="px-4 py-3 font-semibold" scope="col">E-mail</th>
                <th className="px-4 py-3 font-semibold" scope="col">Título</th>
                <th className="px-4 py-3 font-semibold" scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {resultado.itens.map((s) => (
                <tr className="border-b border-azul-suave last:border-0" key={s.id}>
                  <td className="whitespace-nowrap px-4 py-3">{dataHora(s.criadoEm)}</td>
                  <td className="px-4 py-3">
                    <Link className="font-semibold" href={`/admin/submissoes/${s.id}`}>
                      {s.nome}
                    </Link>
                  </td>
                  <td className="px-4 py-3 break-all">{s.email}</td>
                  <td className="px-4 py-3">
                    {s.titulo}
                    {s.veioLink && <span className="ml-2 text-xs text-texto-secundario">(link)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <EtiquetaDeStatus status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resultado.paginas > 1 && (
        <nav aria-label="Páginas" className="mt-6 flex items-center gap-3">
          {resultado.pagina > 1 && (
            <Link className={botao} href={endereco(resultado.pagina - 1)}>
              Anterior
            </Link>
          )}
          <span className="text-sm text-texto-secundario">
            Página {resultado.pagina} de {resultado.paginas}
          </span>
          {resultado.pagina < resultado.paginas && (
            <Link className={botao} href={endereco(resultado.pagina + 1)}>
              Próxima
            </Link>
          )}
        </nav>
      )}
    </Painel>
  );
}

export default function Submissoes({ searchParams }: { searchParams: Busca }) {
  if (!RECURSOS.admin) notFound();
  return (
    <Suspense fallback={<p className="p-8 text-texto-secundario">Carregando...</p>}>
      <Lista buscaDaUrl={searchParams} />
    </Suspense>
  );
}
