import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../../db/schema";

export type Impacto = {
  pessoas: number;
  trilhasSeguidas: number;
  etapasConcluidas: number;
  projetosRegistrados: number;
  vagasSalvas: number;
  propostasRecebidas: number;
};

/**
 * Números agregados da plataforma. Só contagens: nenhum nome, e-mail ou texto de ninguém sai daqui.
 * Os valores de "etapas" e "projetos" somam o que está guardado dentro de cada trilha seguida.
 */
export async function lerImpacto(db: NodePgDatabase<typeof schema>): Promise<Impacto> {
  const r = await db.execute<Record<keyof Impacto, string | number>>(sql`
    select
      (select count(*) from usuario) as "pessoas",
      (select count(*) from trilha_salva) as "trilhasSeguidas",
      (select coalesce(sum(jsonb_array_length(conteudo->'concluidas')), 0)
         from trilha_salva where jsonb_typeof(conteudo->'concluidas') = 'array') as "etapasConcluidas",
      (select coalesce(sum((select count(*) from jsonb_object_keys(conteudo->'repositorios'))), 0)
         from trilha_salva where jsonb_typeof(conteudo->'repositorios') = 'object') as "projetosRegistrados",
      (select count(*) from vaga_salva) as "vagasSalvas",
      (select count(*) from proposta_palestra) as "propostasRecebidas"
  `);
  const linha = r.rows[0];
  const n = (k: keyof Impacto) => Number(linha[k] ?? 0);
  return {
    pessoas: n("pessoas"),
    trilhasSeguidas: n("trilhasSeguidas"),
    etapasConcluidas: n("etapasConcluidas"),
    projetosRegistrados: n("projetosRegistrados"),
    vagasSalvas: n("vagasSalvas"),
    propostasRecebidas: n("propostasRecebidas"),
  };
}

/** Contagens pequenas, de 1 a 4, viram "menos de 5": com tão poucas pessoas, o número exato poderia apontar alguém. */
export function exibirContagem(n: number) {
  if (n <= 0) return "0";
  if (n < 5) return "menos de 5";
  return new Intl.NumberFormat("pt-BR").format(n);
}
