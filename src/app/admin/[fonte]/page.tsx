import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EtiquetaDeStatus, SoParaAdministradoras } from "@/components/admin/guarda";
import { getDb } from "@/db";
import { ehFonte, ehStatus, FONTES, listar, ROTULOS_DE_STATUS, STATUS } from "@/lib/admin/registros";

type Busca = Promise<{ status?: string; busca?: string; pagina?: string }>;

const data = (d: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(d);

async function Lista({ fonte, busca }: { fonte: keyof typeof FONTES; busca: Busca }) {
  const { status, busca: termo, pagina } = await busca;
  const filtro = {
    status: ehStatus(status) ? status : undefined,
    busca: termo?.slice(0, 100),
    pagina: Number.parseInt(pagina ?? "1", 10) || 1,
  };
  const r = await listar(getDb(), fonte, filtro);
  const endereco = (n: number) => {
    const p = new URLSearchParams({ ...(filtro.status ? { status: filtro.status } : {}), ...(filtro.busca ? { busca: filtro.busca } : {}), pagina: String(n) });
    return `/admin/${fonte}?${p}`;
  };

  return (
    <>
      <form className="mb-4 flex flex-wrap items-end gap-3" action={`/admin/${fonte}`}>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar
          <input name="busca" defaultValue={filtro.busca} placeholder="Nome, e-mail ou título" className="rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Status
          <select name="status" defaultValue={filtro.status ?? ""} className="rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal">
            <option value="">Todos</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {ROTULOS_DE_STATUS[s]}
              </option>
            ))}
          </select>
        </label>
        <button className="cursor-pointer rounded-full bg-azul px-5 py-2.5 font-semibold text-white">Filtrar</button>
        <a className="ml-auto" href={`/admin/${fonte}/exportar`}>
          Exportar tudo (CSV)
        </a>
      </form>
      <p className="mb-3 text-sm text-texto-secundario">{r.total} {r.total === 1 ? "registro" : "registros"}</p>
      {r.itens.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao">Nada por aqui.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {r.itens.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-cartao">
              <div className="min-w-0">
                <Link className="font-bold wrap-anywhere" href={`/admin/${fonte}/${i.id}`}>
                  {i.titulo}
                </Link>
                <p className="text-sm text-texto-secundario">
                  {i.nome} · {i.email} · {data(i.criadoEm)}
                </p>
              </div>
              <EtiquetaDeStatus status={i.status} />
            </li>
          ))}
        </ul>
      )}
      {r.paginas > 1 && (
        <nav aria-label="Páginas" className="mt-5 flex items-center gap-4">
          {r.pagina > 1 && <Link href={endereco(r.pagina - 1)}>Anteriores</Link>}
          <span className="text-sm text-texto-secundario">
            Página {r.pagina} de {r.paginas}
          </span>
          {r.pagina < r.paginas && <Link href={endereco(r.pagina + 1)}>Próximas</Link>}
        </nav>
      )}
    </>
  );
}

async function Corpo({ params, searchParams }: { params: Promise<{ fonte: string }>; searchParams: Busca }) {
  const { fonte } = await params;
  if (!ehFonte(fonte)) notFound();
  return (
    <>
      <h1 className="mb-6 text-[2rem] font-bold">{FONTES[fonte].rotulo}</h1>
      <SoParaAdministradoras>
        <Lista fonte={fonte} busca={searchParams} />
      </SoParaAdministradoras>
    </>
  );
}

export default function PaginaDaFonte(props: { params: Promise<{ fonte: string }>; searchParams: Busca }) {
  return (
    <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
      <Corpo {...props} />
    </Suspense>
  );
}
