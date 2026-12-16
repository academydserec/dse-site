import { excluirMinhaTrilha } from "@/app/(site)/conta/acoes";
import { TrilhaGerada } from "@/components/academy/trilha-gerada";
import { AREAS } from "@/lib/trilhas/opcoes";
import { esquemaDeTrilha } from "@/lib/trilhas/trilha";

type Linha = { id: string; vagaId: number | null; area: string; conteudo: unknown; criadaEm: Date };

/** As trilhas que a pessoa criou. O conteúdo guardado é conferido de novo antes de ser exibido. */
export function TrilhasSalvas({ trilhas, tituloDaVaga }: { trilhas: Linha[]; tituloDaVaga: Record<number, string> }) {
  if (trilhas.length === 0) {
    return <p className="text-texto-secundario">Você ainda não tem trilhas. Salve um roadmap na Academy, ou salve uma vaga e crie uma trilha para ela.</p>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {trilhas.map((t) => {
        const lida = esquemaDeTrilha.safeParse(t.conteudo);
        const area = (t.area in AREAS ? t.area : "analise_de_dados") as keyof typeof AREAS;
        return (
          <li key={t.id} className="rounded-[2rem] bg-white p-6 shadow-cartao">
            <details>
              <summary className="cursor-pointer font-bold">
                {lida.success ? lida.data.titulo : "Trilha"}
                <span className="ml-2 text-sm font-normal text-texto-secundario">
                  {t.vagaId && tituloDaVaga[t.vagaId] ? `para "${tituloDaVaga[t.vagaId]}" · ` : ""}
                  {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(t.criadaEm)}
                </span>
              </summary>
              <div className="mt-4">
                {lida.success ? <TrilhaGerada trilha={lida.data} area={area} /> : <p>Não foi possível exibir esta trilha.</p>}
              </div>
            </details>
            <form action={excluirMinhaTrilha.bind(null, t.id)} className="mt-3">
              <button type="submit" className="cursor-pointer text-sm text-texto-secundario underline">
                Excluir trilha
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
