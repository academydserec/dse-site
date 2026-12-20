import Link from "next/link";
import { cacheLife } from "next/cache";
import { Aparecer } from "@/components/aparecer";
import { dataDoEvento, diaEMes, type Evento, eventosPassados, proximosEventos, ROTULO_DA_MODALIDADE } from "@/lib/eventos";

const botaoContorno = "inline-block rounded-full border border-azul px-5 py-3 text-sm font-semibold text-azul no-underline";

function Data({ e, forte = false }: { e: Evento; forte?: boolean }) {
  const { dia, mes } = diaEMes(e);
  return (
    <div className="flex w-28 shrink-0 justify-center">
      <div className={`flex size-18 flex-col items-center justify-center rounded-full leading-tight ${forte ? "bg-azul text-white" : "border-2 border-dashed border-[#6c769e]"}`}>
        <span className="text-xl font-semibold">{dia}</span>
        <span className="text-xs">{mes}</span>
      </div>
    </div>
  );
}

export function CartaoDoProximo({ e }: { e: Evento }) {
  return (
    <div className="lift flex flex-wrap items-center gap-7 rounded-[2.5rem] bg-white p-8 shadow-cartao">
      <Data e={e} forte />
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-2.5">
        <p className="rounded-full bg-azul-suave px-3.5 py-1 text-[0.8125rem] font-semibold text-azul">Próximo evento</p>
        <h3 className="text-2xl font-bold leading-snug">{e.nome}</h3>
        <p className="text-sm font-semibold text-texto-secundario">
          {dataDoEvento(e)} · {ROTULO_DA_MODALIDADE[e.modalidade]} · {e.local}
        </p>
        <p className="text-texto-secundario">{e.resumo}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link className="inline-block rounded-full bg-azul px-7 py-3 font-semibold text-white no-underline" href={`/eventos/${e.slug}`}>
            Ver detalhes
          </Link>
          <a className={botaoContorno} href={`/eventos/${e.slug}/calendario.ics`}>
            Adicionar ao calendário
          </a>
        </div>
      </div>
    </div>
  );
}

export function CartaoDoPassado({ e }: { e: Evento }) {
  return (
    <div className="flex flex-wrap items-center gap-7 px-8">
      <Data e={e} />
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col items-start gap-1.5">
        <p className="text-sm font-semibold text-texto-secundario">
          Edição passada · {dataDoEvento(e)}
          {e.modalidade === "presencial" && " · presencial"}
        </p>
        <h3 className="text-[1.3125rem] font-bold">
          <Link className="text-marinho no-underline" href={`/eventos/${e.slug}`}>
            {e.nome}
          </Link>
        </h3>
        <p className="text-texto-secundario">{e.local}</p>
        {e.links.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-2">
            {e.links.map((l) => (
              <a key={l.url} className={botaoContorno} href={l.url} rel="noopener noreferrer">
                {l.rotulo}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Eventos que ainda vão acontecer. Sem nenhum, não mostra nada. A lista é renovada de hora em hora. */
export async function ProximosEventos({ atrasoInicial = 0 }: { atrasoInicial?: number }) {
  "use cache";
  cacheLife({ revalidate: 3600, expire: 86400 });
  const lista = proximosEventos(new Date());
  return lista.map((e, i) => (
    <Aparecer key={e.slug} atraso={atrasoInicial + i * 130}>
      <CartaoDoProximo e={e} />
    </Aparecer>
  ));
}

export async function EventosPassados({ atrasoInicial = 0 }: { atrasoInicial?: number }) {
  "use cache";
  cacheLife({ revalidate: 3600, expire: 86400 });
  return eventosPassados(new Date()).map((e, i) => (
    <Aparecer key={e.slug} atraso={atrasoInicial + i * 130}>
      <CartaoDoPassado e={e} />
    </Aparecer>
  ));
}
