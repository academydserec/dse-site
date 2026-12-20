import Link from "next/link";
import { SoParaAdministradoras } from "@/components/admin/guarda";
import { getDb } from "@/db";
import { contarPorStatus, FONTES, ROTULOS_DE_STATUS, STATUS, type Fonte } from "@/lib/admin/registros";

async function Resumo() {
  const db = getDb();
  const fontes = Object.keys(FONTES) as Fonte[];
  const dados = await Promise.all(fontes.map((f) => contarPorStatus(db, f)));
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fontes.map((f, i) => (
        <section key={f} className="flex flex-col gap-3 rounded-3xl bg-white p-6 shadow-cartao">
          <h2 className="text-xl font-bold">{FONTES[f].rotulo}</h2>
          <p className="text-sm text-texto-secundario">{FONTES[f].descricao}</p>
          <p className="text-3xl font-bold">{dados[i].total}</p>
          <ul className="flex flex-wrap gap-2 text-sm">
            {STATUS.map((s) => (
              <li key={s}>
                <Link className="rounded-full bg-azul-suave px-3 py-1 no-underline" href={`/admin/${f}?status=${s}`}>
                  {ROTULOS_DE_STATUS[s]}: {dados[i].porStatus[s]}
                </Link>
              </li>
            ))}
          </ul>
          <Link className="font-semibold" href={`/admin/${f}`}>
            Ver todos
          </Link>
        </section>
      ))}
    </div>
  );
}

export default function Admin() {
  return (
    <>
      <h1 className="mb-6 text-[2rem] font-bold">Administração</h1>
      <SoParaAdministradoras>
        <Resumo />
      </SoParaAdministradoras>
    </>
  );
}
