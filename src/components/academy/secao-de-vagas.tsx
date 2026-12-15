import { ListaDeVagas } from "@/components/academy/lista-de-vagas";
import { CONTATO_PARCERIA } from "@/lib/conteudo";
import { coletarVagas } from "@/lib/vagas/coleta";

function quando(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Recife",
  }).format(new Date(iso));
}

export async function SecaoDeVagas() {
  const { vagas, coletadoEm } = await coletarVagas();

  if (!coletadoEm) {
    return (
      <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao" role="status">
        Não conseguimos buscar as vagas agora. Tente novamente mais tarde.
      </p>
    );
  }
  return (
    <>
      <ListaDeVagas vagas={vagas} emailDeDenuncia={CONTATO_PARCERIA.emailsDestino[0]} />
      <p className="text-sm text-texto-secundario">
        Última coleta: {quando(coletadoEm)} · Fonte: Portal Gupy (portal.gupy.io). A candidatura acontece na
        página de origem; a DSE não participa do processo seletivo.
      </p>
    </>
  );
}
