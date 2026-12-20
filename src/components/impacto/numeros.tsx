import { cacheLife } from "next/cache";
import { getDb } from "@/db";
import { EVENTOS, eventosPassados } from "@/lib/eventos";
import { exibirContagem, lerImpacto, type Impacto } from "@/lib/impacto/impacto";
import { lerSemanal } from "@/lib/semanal/ler";

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-3xl bg-white p-5 text-center shadow-cartao">
      <span className={`font-titulo font-bold text-azul ${valor.length > 6 ? "text-xl" : "text-3xl"}`}>{valor}</span>
      <span className="text-sm text-texto-secundario">{rotulo}</span>
    </li>
  );
}

/** "A DSE em números": só totais, nunca dados de uma pessoa. Atualizado de hora em hora. */
export async function NumerosDaDse() {
  "use cache";
  cacheLife({ revalidate: 3600, expire: 86400 });

  let i: Impacto | null = null;
  try {
    i = await lerImpacto(getDb());
  } catch {
    // Sem banco, a seção mostra só o que não depende dele
  }
  const { vagas, trilhas } = lerSemanal();
  const roadmaps = Object.values(trilhas).reduce((n, t) => n + Object.keys(t ?? {}).length, 0);

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Numero valor={String(eventosPassados(new Date(), EVENTOS).length)} rotulo="eventos realizados" />
      <Numero valor={String(vagas.length)} rotulo="vagas em dados esta semana" />
      <Numero valor={String(roadmaps)} rotulo="roadmaps de estudo" />
      {i && (
        <>
          <Numero valor={exibirContagem(i.pessoas)} rotulo="pessoas com perfil na Academy" />
          <Numero valor={exibirContagem(i.trilhasSeguidas)} rotulo="trilhas sendo seguidas" />
          <Numero valor={exibirContagem(i.etapasConcluidas)} rotulo="etapas de estudo concluídas" />
          <Numero valor={exibirContagem(i.projetosRegistrados)} rotulo="projetos registrados no portfólio" />
          <Numero valor={exibirContagem(i.vagasSalvas)} rotulo="vagas salvas" />
          <Numero valor={exibirContagem(i.propostasRecebidas)} rotulo="propostas de palestra recebidas" />
        </>
      )}
    </ul>
  );
}
