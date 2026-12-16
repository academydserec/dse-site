import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cartao } from "@/components/cartao";
import { FormularioDeTopico } from "@/components/forum/formularios";
import { Participar, Regras } from "@/components/forum/participar";
import { Topo } from "@/components/topo";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { listarTopicos, TOPICOS_POR_PAGINA } from "@/lib/forum/banco";
import { CATEGORIAS, ehModerador, type Categoria } from "@/lib/forum/regras";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Fórum", description: "Converse com a comunidade DSE sobre dados, carreira e projetos." };

type Busca = Promise<{ categoria?: string; pagina?: string }>;

const data = (d: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Recife" }).format(d);
const aba = (ativa: boolean) => `rounded-full border border-azul px-4 py-2 no-underline ${ativa ? "bg-azul text-white" : "bg-white"}`;

async function Topicos({ busca }: { busca: Busca }) {
  const { categoria: c, pagina: p } = await busca;
  const categoria = c && Object.hasOwn(CATEGORIAS, c) ? (c as Categoria) : undefined;
  const pagina = Math.min(1000, Math.max(1, Number.parseInt(p ?? "1", 10) || 1));
  const pessoa = await usuarioAtual();

  let lista: Awaited<ReturnType<typeof listarTopicos>>;
  try {
    lista = await listarTopicos(getDb(), { categoria, pagina });
  } catch {
    return <p role="status">Não conseguimos carregar o fórum agora. Tente novamente em instantes.</p>;
  }
  const paginas = Math.max(1, Math.ceil(lista.total / TOPICOS_POR_PAGINA));
  const endereco = (n: number) => `/forum?${new URLSearchParams({ ...(categoria ? { categoria } : {}), pagina: String(n) })}`;

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Categorias" className="flex flex-wrap gap-2">
        <Link className={aba(!categoria)} href="/forum">
          Tudo
        </Link>
        {Object.entries(CATEGORIAS).map(([v, r]) => (
          <Link key={v} className={aba(categoria === v)} href={`/forum?categoria=${v}`}>
            {r}
          </Link>
        ))}
      </nav>
      {pessoa && ehModerador(pessoa.email) && <Link href="/forum/moderacao">Abrir a fila de moderação</Link>}
      {lista.itens.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao">Ainda não há tópicos aqui. Que tal abrir o primeiro?</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.itens.map((t) => (
            <li key={t.id} className="rounded-3xl bg-white p-5 shadow-cartao">
              <p className="text-xs font-semibold text-azul">{CATEGORIAS[t.categoria as Categoria] ?? "Fórum"}</p>
              <h3 className="text-lg font-bold wrap-break-word">
                <Link className="no-underline" href={`/forum/${t.id}`}>
                  {t.titulo}
                </Link>
              </h3>
              <p className="text-sm text-texto-secundario">
                {t.autor ?? "Usuário removido"} · {t.respostas} {t.respostas === 1 ? "resposta" : "respostas"} · última atividade {data(t.atividadeEm)}
                {t.trancado && " · trancado"}
              </p>
            </li>
          ))}
        </ul>
      )}
      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center gap-4">
          {pagina > 1 && <Link href={endereco(pagina - 1)}>Anteriores</Link>}
          <span className="text-sm text-texto-secundario">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas && <Link href={endereco(pagina + 1)}>Próximas</Link>}
        </nav>
      )}
    </div>
  );
}

export default function Forum({ searchParams }: { searchParams: Busca }) {
  if (!RECURSOS.forum) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Fórum da comunidade</h1>
        <p className="max-w-165 text-lg text-azul-gelo">Dúvidas, carreira, estudos e projetos. Ler é aberto; para escrever, entre com o Google.</p>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-8 px-4 pt-4 pb-16 sm:px-6">
        <details className="rounded-3xl bg-azul-suave p-5">
          <summary className="cursor-pointer font-semibold">Regras de convivência</summary>
          <div className="mt-3">
            <Regras />
          </div>
        </details>
        <Suspense fallback={<p className="text-texto-secundario">Carregando tópicos...</p>}>
          <Topicos busca={searchParams} />
        </Suspense>
        <Cartao className="border-t-[6px] border-azul">
          <h2 className="text-2xl font-bold">Abrir um tópico</h2>
          <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
            <Participar retorno="/forum">
              <FormularioDeTopico />
            </Participar>
          </Suspense>
        </Cartao>
      </main>
    </>
  );
}
