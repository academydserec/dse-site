import { lerProgresso } from "@/lib/conta/progresso";

type Linha = { id: string; conteudo: unknown };

/** Os repositórios que a pessoa registrou nas etapas das trilhas. */
export function Portfolio({ trilhas }: { trilhas: Linha[] }) {
  const projetos = trilhas.flatMap((t) => {
    const p = lerProgresso(t.conteudo);
    const c = t.conteudo as { titulo?: string; etapas?: { projeto?: { nome?: string } }[] };
    return [
      ...Object.entries(p.repositorios).map(([etapa, link]) => ({ link, nome: c.etapas?.[Number(etapa)]?.projeto?.nome ?? "Projeto", trilha: c.titulo })),
      ...p.outrosRepositorios.map((link) => ({ link, nome: "Projeto de uma versão anterior", trilha: c.titulo })),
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
      {projetos.map((p, i) => (
        <li key={i} className="rounded-3xl bg-white p-4 shadow-cartao">
          <p className="font-bold">{p.nome}</p>
          <p className="text-sm text-texto-secundario">{p.trilha}</p>
          <a className="text-sm break-all" href={p.link} target="_blank" rel="noopener noreferrer">
            {p.link}
          </a>
        </li>
      ))}
    </ul>
  );
}
