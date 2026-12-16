import { buscaNoGithub, type Trilha } from "@/lib/trilhas/trilha";

const chip = "rounded-full bg-azul-suave px-3 py-1 text-sm";
const semanasDe = (inicio: number, fim: number) => (inicio === fim ? `semana ${inicio}` : `semanas ${inicio} a ${fim}`);

/** A trilha como um caminho: ponto de partida, etapas em ordem (com o período de cada uma) e a meta. */
export function Roadmap({
  trilha,
  meta,
  progresso,
}: {
  trilha: Trilha;
  meta: string;
  /** Só para quem está seguindo a trilha: o que já concluiu e como marcar. */
  progresso?: { concluidas: number[]; ocupado: boolean; marcar: (indice: number, feita: boolean) => void };
}) {
  const total = trilha.etapas.reduce((soma, e) => soma + e.semanas, 0);
  // Período de cada etapa, somando as anteriores
  const periodos = trilha.etapas.map((e, i) => {
    const antes = trilha.etapas.slice(0, i).reduce((soma, x) => soma + x.semanas, 0);
    return semanasDe(antes + 1, antes + e.semanas);
  });

  return (
    <article className="flex flex-col gap-4" aria-label="Roadmap de estudos">
      <header className="flex flex-col gap-1">
        <h3 className="text-2xl font-bold">{trilha.titulo}</h3>
        <p className="text-texto-secundario">{trilha.resumo}</p>
        <p className="text-sm font-semibold text-azul">
          {trilha.etapas.length} etapas · cerca de {total} semanas
        </p>
      </header>

      {/* A linha vertical fica atrás dos marcadores */}
      <ol className="relative flex flex-col gap-5 before:absolute before:top-4 before:bottom-4 before:left-[1.1rem] before:w-0.5 before:bg-azul-claro">
        <li className="relative flex items-center gap-4">
          <span className="z-10 size-9 shrink-0 rounded-full border-4 border-azul bg-white" aria-hidden="true" />
          <p className="font-semibold">Você está aqui</p>
        </li>
        {trilha.etapas.map((etapa, i) => (
          <li className="relative flex gap-4" key={`${i}-${etapa.titulo}`}>
            <span
              aria-hidden="true"
              className={`z-10 flex size-9 shrink-0 items-center justify-center rounded-full font-titulo font-bold text-white ${
                progresso?.concluidas.includes(i) ? "bg-emerald-600" : "bg-azul"
              }`}
            >
              {progresso?.concluidas.includes(i) ? "✓" : i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-3xl bg-fundo p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h4 className="text-lg font-bold">{etapa.titulo}</h4>
                <span className={chip}>{periodos[i]}</span>
              </div>
              <ul className="list-disc space-y-1 pl-5">
                {etapa.objetivos.map((o, j) => (
                  <li key={j}>{o}</li>
                ))}
              </ul>
              {etapa.ferramentas.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Ferramentas open-source">
                  {etapa.ferramentas.map((f, j) => (
                    <li key={j}>
                      <a className={`${chip} inline-block no-underline`} href={buscaNoGithub(f)} target="_blank" rel="noopener noreferrer">
                        {f}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {etapa.dica && (
                <p className="rounded-2xl border-l-4 border-azul bg-azul-suave px-4 py-3 text-sm">
                  <strong>Conselho do mentor:</strong> {etapa.dica}
                </p>
              )}
              <p className="text-sm">
                <strong>Pratique:</strong> {etapa.projeto.nome}. {etapa.projeto.descricao}{" "}
                <span className="text-texto-secundario">Entregue: {etapa.projeto.entregavel}</span>
              </p>
              {progresso && (
                <label className="flex cursor-pointer items-center gap-3 self-start rounded-full border border-azul bg-white px-4 py-2 font-semibold has-checked:bg-azul-suave has-disabled:opacity-60">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={progresso.concluidas.includes(i)}
                    disabled={progresso.ocupado}
                    onChange={(e) => progresso.marcar(i, e.target.checked)}
                  />
                  Concluí esta etapa
                </label>
              )}
            </div>
          </li>
        ))}
        <li className="relative flex items-center gap-4">
          <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" aria-hidden="true">
            ✓
          </span>
          <p className="font-semibold">Meta: {meta}</p>
        </li>
      </ol>
    </article>
  );
}
