import { buscaNoGithub, type Trilha } from "@/lib/trilhas/trilha";
import { AREAS } from "@/lib/trilhas/opcoes";

const chip = "rounded-full bg-azul-suave px-3 py-1 text-sm";

/** A trilha pronta. Tudo é texto simples; os links de busca são montados aqui, nunca vêm da IA. */
export function TrilhaGerada({ trilha, area }: { trilha: Trilha; area: keyof typeof AREAS }) {
  const semanas = trilha.etapas.reduce((soma, e) => soma + e.semanas, 0);
  return (
    <article className="flex w-full flex-col gap-5" aria-label="Trilha gerada">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-azul">
          {AREAS[area]} · cerca de {semanas} {semanas === 1 ? "semana" : "semanas"}
        </p>
        <h3 className="text-2xl font-bold">{trilha.titulo}</h3>
        <p className="text-texto-secundario">{trilha.resumo}</p>
      </header>

      <ol className="flex flex-col gap-4">
        {trilha.etapas.map((etapa, i) => (
          <li className="flex flex-col gap-3 rounded-3xl bg-fundo p-5" key={`${i}-${etapa.titulo}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-azul font-titulo font-bold text-white"
              >
                {i + 1}
              </span>
              <h4 className="text-lg font-bold">{etapa.titulo}</h4>
              <span className={chip}>
                {etapa.semanas} {etapa.semanas === 1 ? "semana" : "semanas"}
              </span>
            </div>
            <ul className="list-disc space-y-1 pl-6">
              {etapa.objetivos.map((o, j) => (
                <li key={j}>{o}</li>
              ))}
            </ul>
            {etapa.ferramentas.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Ferramentas open-source">
                {etapa.ferramentas.map((f, j) => (
                  <li key={j}>
                    <a
                      className={`${chip} inline-block no-underline`}
                      href={buscaNoGithub(f)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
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
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm font-semibold text-azul">Projeto open-source</p>
              <p className="font-bold">{etapa.projeto.nome}</p>
              <p className="text-texto-secundario">{etapa.projeto.descricao}</p>
              <p className="mt-1 text-sm">
                <strong>Entregável:</strong> {etapa.projeto.entregavel}
              </p>
              <a
                className="mt-2 inline-block text-sm font-semibold"
                href={buscaNoGithub(`${etapa.projeto.nome} ${AREAS[area]}`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Procurar projetos parecidos no GitHub
              </a>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
