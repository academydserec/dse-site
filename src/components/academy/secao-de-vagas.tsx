import { ListaDeVagas } from "@/components/academy/lista-de-vagas";
import { CONTATO_PARCERIA } from "@/lib/conteudo";
import { lerSemanal } from "@/lib/semanal/ler";

function dia(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(new Date(iso));
}

export function SecaoDeVagas() {
  const { vagas, geradoEm } = lerSemanal();

  if (!geradoEm || vagas.length === 0) {
    return (
      <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao" role="status">
        As vagas desta semana ainda estão sendo reunidas. Volte em breve.
      </p>
    );
  }
  return (
    <>
      <ListaDeVagas vagas={vagas} emailDeDenuncia={CONTATO_PARCERIA.emailsDestino[0]} />
      <p className="text-sm text-texto-secundario">
        Atualizado em {dia(geradoEm)} (a lista é renovada toda semana) · Fonte: Portal Gupy (portal.gupy.io). A
        candidatura acontece na página de origem; a DSE não participa do processo seletivo.
      </p>
    </>
  );
}
