import { tirarDoPortfolio } from "@/app/(site)/conta/acoes";
import { lerProgresso } from "@/lib/conta/progresso";

type Linha = { id: string; conteudo: unknown };

/** Os repositórios que a pessoa registrou nas etapas das trilhas, cada um com o botão de remover. */
export function Portfolio({ trilhas }: { trilhas: Linha[] }) {
  const projetos = trilhas.flatMap((t) => {
    const p = lerProgresso(t.conteudo);
    const c = t.conteudo as { titulo?: string; etapas?: { projeto?: { nome?: string } }[] };
    return [
      ...Object.entries(p.repositorios).map(([etapa, link]) => ({
        trilhaId: t.id,
        etapa: Number(etapa) as number | null,
        link,
        nome: c.etapas?.[Number(etapa)]?.projeto?.nome ?? "Projeto",
        trilha: c.titulo,
      })),
      ...p.outrosRepositorios.map((link) => ({ trilhaId: t.id, etapa: null as number | null, link, nome: "Projeto de uma versão anterior", trilha: c.titulo })),
    ];
  });

  if (projetos.length === 0) {
    return (
      <p className="text-texto-secundario">
        Ao concluir uma etapa, cole o link do repositório do projeto. Ele aparece aqui, só para você.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {projetos.map((p) => (
        <li key={`${p.trilhaId}-${p.etapa}-${p.link}`} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-cartao">
          <div className="min-w-0">
            <p className="font-bold">{p.nome}</p>
            <p className="text-sm text-texto-secundario">{p.trilha}</p>
            <a className="text-sm break-all" href={p.link} target="_blank" rel="noopener noreferrer">
              {p.link}
            </a>
          </div>
          <form action={tirarDoPortfolio.bind(null, p.trilhaId, p.etapa, p.link)}>
            <button
              type="submit"
              className="cursor-pointer rounded-full border border-red-700 px-4 py-2 text-sm font-semibold text-red-800"
              aria-label={`Remover ${p.nome} do portfólio`}
            >
              Remover do portfólio
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
