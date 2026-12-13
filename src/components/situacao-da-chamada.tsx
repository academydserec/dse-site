import { connection } from "next/server";
import { CHAMADA_ATUAL, CHAMADAS, chamadaAberta } from "@/lib/chamadas";

const data = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );

/** Aberta ou encerrada: depende da hora, então é calculada a cada acesso. */
export async function SituacaoDaChamada({ children }: { children?: React.ReactNode }) {
  await connection();
  const chamada = CHAMADAS[CHAMADA_ATUAL];
  if (!chamadaAberta(chamada)) {
    return (
      <p className="font-semibold">
        {chamada.prazoFinal ? "As submissões foram encerradas." : "As submissões abrem em breve."}
      </p>
    );
  }
  return (
    <>
      <p className="font-semibold">
        Submissões abertas até {data(chamada.prazoFinal!)}.
        {chamada.divulgacaoDosAprovados &&
          ` Aprovados divulgados em ${data(chamada.divulgacaoDosAprovados)}.`}
      </p>
      {children}
    </>
  );
}
