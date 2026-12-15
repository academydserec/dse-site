import { cacheLife } from "next/cache";
import { tratarVagas, type Vaga } from "./tratar";

/** Endereço que o próprio portal da Gupy usa para listar vagas. Não é uma API documentada: pode mudar. */
const ORIGEM = "https://portal.gupy.io/api/job-search/jobs";

const BUSCAS = [
  "analista de dados",
  "engenheiro de dados",
  "engenheira de dados",
  "cientista de dados",
  "machine learning",
  "analytics engineer",
  "business intelligence",
];

export type Coleta = {
  vagas: Vaga[];
  /** Instante da coleta (ISO), ou null se nenhuma busca respondeu. */
  coletadoEm: string | null;
};

async function buscar(termo: string): Promise<unknown[]> {
  const url = new URL(ORIGEM);
  url.search = new URLSearchParams({
    jobName: termo,
    limit: "30",
    offset: "0",
    sortBy: "publishedDate",
    sortOrder: "desc",
  }).toString();
  const resposta = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "DSE-Academy/1.0 (comunidade sem fins lucrativos)" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!resposta.ok) throw new Error(`Gupy respondeu ${resposta.status}`);
  const corpo: unknown = await resposta.json();
  const lista = (corpo as { data?: unknown } | null)?.data;
  return Array.isArray(lista) ? lista : [];
}

/**
 * Vagas de dados da Gupy, guardadas por 30 minutos (poucas consultas, sem sobrecarregar a origem).
 * Se a origem falhar, devolve a lista vazia em vez de derrubar a página.
 */
export async function coletarVagas(): Promise<Coleta> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });

  const respostas = await Promise.allSettled(BUSCAS.map(buscar));
  const ok = respostas.filter((r) => r.status === "fulfilled");
  if (ok.length === 0) {
    console.error("Coleta de vagas: nenhuma busca respondeu");
    return { vagas: [], coletadoEm: null };
  }
  return {
    vagas: tratarVagas(ok.flatMap((r) => r.value)),
    coletadoEm: new Date().toISOString(),
  };
}
