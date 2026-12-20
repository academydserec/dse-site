import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { mudarStatus } from "@/app/admin/acoes";
import { EtiquetaDeStatus, SoParaAdministradoras } from "@/components/admin/guarda";
import { getDb } from "@/db";
import { buscar, ehFonte, ROTULOS_DE_STATUS, STATUS, type Fonte } from "@/lib/admin/registros";

async function Detalhe({ fonte, id }: { fonte: Fonte; id: string }) {
  const d = await buscar(getDb(), fonte, id);
  if (!d) notFound();
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[1.75rem] font-bold wrap-anywhere">{d.titulo}</h1>
        <EtiquetaDeStatus status={d.status} />
      </div>
      <p className="text-texto-secundario">
        {d.nome} · {d.email} · {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Recife" }).format(d.criadoEm)}
      </p>
      <dl className="grid gap-x-6 gap-y-2 rounded-3xl bg-white p-6 shadow-cartao sm:grid-cols-2">
        {d.campos.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt className="text-sm font-semibold">{rotulo}</dt>
            <dd className="wrap-anywhere">{valor}</dd>
          </div>
        ))}
      </dl>
      {d.texto && (
        <section className="rounded-3xl bg-white p-6 shadow-cartao">
          <h2 className="mb-2 text-lg font-bold">Texto</h2>
          {/* Texto puro: o que as pessoas enviam nunca vira HTML */}
          <p className="wrap-anywhere whitespace-pre-wrap">{d.texto}</p>
        </section>
      )}
      {d.link && (
        <p>
          Documento enviado:{" "}
          <a className="wrap-anywhere" href={d.link} target="_blank" rel="noopener noreferrer">
            {d.link}
          </a>
        </p>
      )}
      <form action={mudarStatus} className="flex flex-wrap items-end gap-3 rounded-3xl bg-azul-suave p-5">
        <input type="hidden" name="fonte" value={fonte} />
        <input type="hidden" name="id" value={d.id} />
        <label className="flex flex-col gap-1 font-semibold">
          Mudar status
          <select name="status" defaultValue={d.status} className="rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal">
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {ROTULOS_DE_STATUS[s]}
              </option>
            ))}
          </select>
        </label>
        <button className="cursor-pointer rounded-full bg-azul px-5 py-2.5 font-semibold text-white">Salvar</button>
      </form>
      <Link href={`/admin/${fonte}`}>Voltar à lista</Link>
    </article>
  );
}

async function Corpo({ params }: { params: Promise<{ fonte: string; id: string }> }) {
  const { fonte, id } = await params;
  if (!ehFonte(fonte)) notFound();
  return (
    <SoParaAdministradoras>
      <Detalhe fonte={fonte} id={id} />
    </SoParaAdministradoras>
  );
}

export default function PaginaDoRegistro(props: { params: Promise<{ fonte: string; id: string }> }) {
  return (
    <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
      <Corpo {...props} />
    </Suspense>
  );
}
