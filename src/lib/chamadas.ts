// Chamadas de trabalhos (Call4Papers) abertas pela DSE.
// O envio só abre quando `prazoFinal` estiver preenchido e no futuro.
export const CHAMADAS = {
  "pgday-recife-2027": {
    nome: "PGDay Recife 2027",
    logo: { src: "/brand/postgresql.png", alt: "Logo do PostgreSQL", largura: 540, altura: 557 },
    // Formato do prazo: "2027-01-15T23:59:00-03:00" (fim do dia, horário de Recife)
    prazoFinal: "2027-01-15T23:59:00-03:00" as string | null,
    divulgacaoDosAprovados: null as string | null,
  },
} as const;

/** A chamada que o site divulga e recebe no momento. */
export const CHAMADA_ATUAL = "pgday-recife-2027" satisfies keyof typeof CHAMADAS;

export type IdDaChamada = keyof typeof CHAMADAS;

export function buscarChamada(id: unknown) {
  return typeof id === "string" && Object.hasOwn(CHAMADAS, id)
    ? { id: id as IdDaChamada, ...CHAMADAS[id as IdDaChamada] }
    : null;
}

export function chamadaAberta(
  chamada: { prazoFinal: string | null },
  agora: Date = new Date(),
) {
  const prazo = chamada.prazoFinal ? new Date(chamada.prazoFinal) : null;
  return prazo !== null && !Number.isNaN(prazo.getTime()) && agora <= prazo;
}
