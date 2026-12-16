import { buscaNoGithub, type IdeiaDeProjeto } from "@/lib/trilhas/trilha";

/** A ideia de projeto de portfólio da área, sugerida toda semana. */
export function IdeiaDoProjeto({ projeto, area }: { projeto: IdeiaDeProjeto; area: string }) {
  return (
    <section className="flex flex-col gap-3 rounded-[2rem] bg-azul-suave p-5 sm:p-7" aria-label={`Ideia de projeto de ${area}`}>
      <p className="text-sm font-semibold text-azul">Ideia de projeto da semana · {area}</p>
      <h3 className="text-2xl font-bold">{projeto.nome}</h3>
      <p>{projeto.problema}</p>
      <p>
        <strong>Dados:</strong> {projeto.dados}
      </p>
      {projeto.ferramentas.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ferramentas">
          {projeto.ferramentas.map((f, i) => (
            <li className="rounded-full bg-white px-3 py-1 text-sm" key={i}>
              {f}
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="font-semibold">Como começar</p>
          <ol className="list-decimal space-y-1 pl-5">
            {projeto.passos.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </div>
        <div>
          <p className="font-semibold">O que entregar</p>
          <ul className="list-disc space-y-1 pl-5">
            {projeto.entregaveis.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      </div>
      <a className="self-start font-semibold" href={buscaNoGithub(`${projeto.nome} ${area}`)} target="_blank" rel="noopener noreferrer">
        Procurar projetos parecidos no GitHub
      </a>
    </section>
  );
}
