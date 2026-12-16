import { excluirMinhaTrilha } from "@/app/(site)/conta/acoes";
import { TrilhaEmAndamento } from "@/components/conta/trilha-em-andamento";
import { lerProgresso, nivelDaTrilha, temVersaoNova } from "@/lib/conta/progresso";
import { lerSemanal } from "@/lib/semanal/ler";
import { AREAS, NIVEIS_DE_TRILHA } from "@/lib/trilhas/opcoes";
import { esquemaDeTrilha } from "@/lib/trilhas/trilha";

type Linha = { id: string; area: string; conteudo: unknown; criadaEm: Date };

/** As trilhas que a pessoa segue. O conteúdo guardado é conferido de novo antes de ser exibido. */
export function TrilhasSalvas({ trilhas, stacksDoPerfil }: { trilhas: Linha[]; stacksDoPerfil: string[] }) {
  if (trilhas.length === 0) {
    return (
      <p className="text-texto-secundario">
        Você ainda não segue nenhuma trilha. Escolha um roadmap na <a href="/academy#trilhas">Academy</a> e clique em
        &quot;Seguir esta trilha&quot;.
      </p>
    );
  }
  const { trilhas: publicadas, contagem } = lerSemanal();

  return (
    <ul className="flex flex-col gap-4">
      {trilhas.map((t) => {
        const lida = esquemaDeTrilha.safeParse(t.conteudo);
        const area = AREAS[t.area as keyof typeof AREAS] ?? "Dados";
        const nivel = nivelDaTrilha(t.conteudo);
        const publicada = publicadas[t.area as keyof typeof AREAS]?.[nivel];
        const inicio = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(t.criadaEm);
        return (
          <li key={t.id} className="rounded-[2rem] bg-white p-6 shadow-cartao">
            {lida.success ? (
              <TrilhaEmAndamento
                id={t.id}
                trilha={lida.data}
                meta={`vaga ${NIVEIS_DE_TRILHA[nivel].rotulo} em ${area}`}
                resumoDoTopo={`${area} · desde ${inicio}`}
                inicial={lerProgresso(t.conteudo)}
                stacksDoPerfil={stacksDoPerfil}
                contagem={contagem}
                temVersaoNova={publicada ? temVersaoNova(lida.data, publicada) : false}
              />
            ) : (
              <p>Não foi possível exibir esta trilha.</p>
            )}
            <form action={excluirMinhaTrilha.bind(null, t.id)} className="mt-3">
              <button type="submit" className="cursor-pointer text-sm text-texto-secundario underline">
                Deixar de seguir
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
