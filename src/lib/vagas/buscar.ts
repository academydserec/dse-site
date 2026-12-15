/** Endereço que o próprio portal da Gupy usa para listar vagas. Não é uma API documentada: pode mudar. */
const ORIGEM = "https://portal.gupy.io/api/job-search/jobs";

export const BUSCAS = [
  "analista de dados",
  "engenheiro de dados",
  "engenheira de dados",
  "cientista de dados",
  "machine learning",
  "analytics engineer",
  "business intelligence",
];

async function buscarTermo(termo: string, buscar: typeof fetch): Promise<unknown[]> {
  const url = new URL(ORIGEM);
  url.search = new URLSearchParams({
    jobName: termo,
    limit: "30",
    offset: "0",
    sortBy: "publishedDate",
    sortOrder: "desc",
  }).toString();
  const resposta = await buscar(url, {
    headers: { Accept: "application/json", "User-Agent": "DSE-Academy/1.0 (comunidade sem fins lucrativos)" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!resposta.ok) throw new Error(`Gupy respondeu ${resposta.status}`);
  const corpo: unknown = await resposta.json();
  const lista = (corpo as { data?: unknown } | null)?.data;
  return Array.isArray(lista) ? lista : [];
}

/**
 * Faz as buscas na Gupy, uma de cada vez e com pausa entre elas (poucas consultas, sem sobrecarregar a
 * origem). Devolve o que veio e quantas buscas responderam; falha se nenhuma respondeu.
 */
export async function buscarVagasNaGupy(buscar: typeof fetch = fetch, pausaMs = 1500) {
  const brutas: unknown[] = [];
  let respondidas = 0;
  for (const termo of BUSCAS) {
    try {
      brutas.push(...(await buscarTermo(termo, buscar)));
      respondidas++;
    } catch (falha) {
      console.warn(`Busca "${termo}" falhou: ${falha instanceof Error ? falha.message : "erro"}`);
    }
    if (pausaMs) await new Promise((r) => setTimeout(r, pausaMs));
  }
  if (respondidas === 0) throw new Error("Nenhuma busca na Gupy respondeu");
  return { brutas, respondidas };
}
