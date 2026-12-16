/**
 * Rotina semanal (GitHub Actions): busca as vagas na Gupy, valida, calcula as ferramentas mais pedidas e
 * gera, com IA, uma trilha de estudo por área, igual para todas as pessoas. Grava src/data/semanal.json,
 * que o site lê. Se algo falhar, o que já estava publicado continua valendo.
 *
 * Uso: npx tsx scripts/atualizar-semanal.mts   (GROQ_API_KEY é opcional: sem ela, só as vagas se atualizam)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { lerConfigGroq } from "../src/lib/env";
import {
  esquemaDeRoadmaps,
  esquemaDeVagasDaSemana,
  ROADMAPS_VAZIOS,
  type Roadmaps,
  type VagasDaSemana,
} from "../src/lib/semanal/esquema";
import { AREAS, NIVEIS_DE_TRILHA } from "../src/lib/trilhas/opcoes";
import { FalhaDaIA, pedirIdeiaDeProjeto, pedirTrilha } from "../src/lib/trilhas/groq";
import { areaDaVaga } from "../src/lib/trilhas/vaga";
import { buscarVagasNaGupy } from "../src/lib/vagas/buscar";
import { ferramentasNoTexto, tratarVagas } from "../src/lib/vagas/tratar";

const ARQUIVO_DE_VAGAS = "src/data/semanal.json";
const ARQUIVO_DE_ROADMAPS = "src/data/roadmaps.json";
const MINIMO_DE_VAGAS = 5;
const PAUSA_MS = 60_000;
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

function roadmapsAnteriores(): Roadmaps {
  if (!existsSync(ARQUIVO_DE_ROADMAPS)) return ROADMAPS_VAZIOS;
  const lido = esquemaDeRoadmaps.safeParse(JSON.parse(readFileSync(ARQUIVO_DE_ROADMAPS, "utf8")));
  return lido.success ? lido.data : ROADMAPS_VAZIOS;
}

const areas = Object.keys(AREAS) as (keyof typeof AREAS)[];
const antes = roadmapsAnteriores();

// 1. Vagas
const { brutas, respondidas } = await buscarVagasNaGupy();
const vagas = tratarVagas(brutas);
console.log(`Gupy: ${respondidas} buscas responderam, ${brutas.length} recebidas, ${vagas.length} aprovadas`);
if (vagas.length < MINIMO_DE_VAGAS) {
  // Melhor manter a lista da semana passada do que publicar uma lista quase vazia
  throw new Error(`Só ${vagas.length} vagas passaram nas validações (mínimo ${MINIMO_DE_VAGAS}); nada foi alterado`);
}

// 2. Ferramentas mais pedidas, no geral e por área
function maisPedidas(lista: typeof vagas, quantas = 6) {
  const contagem = new Map<string, number>();
  for (const v of lista) for (const f of v.stack) contagem.set(f, (contagem.get(f) ?? 0) + 1);
  return [...contagem].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, quantas).map(([f]) => f);
}
const niveis = Object.keys(NIVEIS_DE_TRILHA) as (keyof typeof NIVEIS_DE_TRILHA)[];
const geral = maisPedidas(vagas);
const daArea = (area: keyof typeof AREAS) => vagas.filter((v) => areaDaVaga(v.titulo) === area);

// O que as vagas de cada área e nível pedem; com poucas vagas, usa a área inteira e, por fim, o geral
const demanda: VagasDaSemana["demanda"] = {};
for (const area of areas) {
  const daAreaToda = daArea(area);
  const base = daAreaToda.length >= 3 ? maisPedidas(daAreaToda) : geral;
  const porNivel: NonNullable<VagasDaSemana["demanda"][typeof area]> = {};
  for (const nivel of niveis) {
    const doNivel = daAreaToda.filter((v) =>
      nivel === "junior" ? v.nivel === "Júnior" || v.nivel === "Estágio" : v.nivel === NIVEIS_DE_TRILHA[nivel].rotulo,
    );
    porNivel[nivel] = doNivel.length >= 3 ? maisPedidas(doNivel) : base;
  }
  demanda[area] = porNivel;
}

// 3. Trilhas (uma por área e nível) e uma ideia de projeto por área, iguais para todas as pessoas
const trilhas: Roadmaps["trilhas"] = structuredClone(antes.trilhas);
const projetos: Roadmaps["projetos"] = { ...antes.projetos };
const config = lerConfigGroq();

/** Tenta até 3 vezes; devolve null se não der (aí vale o que já estava publicado). */
async function comTentativas<T>(rotulo: string, pedir: () => Promise<T>): Promise<T | null> {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const r = await pedir();
      console.log(`${rotulo}: ok`);
      await dormir(PAUSA_MS); // folga entre as chamadas, por causa do limite por minuto da IA
      return r;
    } catch (falha) {
      const motivo = falha instanceof FalhaDaIA ? falha.motivo : "erro";
      console.warn(`${rotulo}: falhou (${motivo})${tentativa < 2 ? ", tentando de novo" : ", mantendo o anterior"}`);
      await dormir(motivo === "ocupada" ? 65_000 : 8_000);
    }
  }
  return null;
}

if (!config) {
  console.warn("GROQ_API_KEY ausente: trilhas e projetos não foram atualizados");
} else {
  for (const area of areas) {
    for (const nivel of niveis) {
      const { rotulo, estudo } = NIVEIS_DE_TRILHA[nivel];
      const objetivo = `Preparar-se para uma vaga ${rotulo} na área. Ferramentas mais pedidas nas vagas: ${(demanda[area]?.[nivel] ?? []).join(", ")}.`;
      const trilha = await comTentativas(`Trilha de ${AREAS[area]} (${rotulo})`, () =>
        pedirTrilha({ area, nivel: estudo, horas: "6", objetivo }, config),
      );
      if (trilha) (trilhas[area] ??= {})[nivel] = trilha;
    }
    const ferramentas = maisPedidas(daArea(area));
    const projeto = await comTentativas(`Projeto de ${AREAS[area]}`, () =>
      pedirIdeiaDeProjeto(area, ferramentas.length ? ferramentas : geral, config),
    );
    if (projeto) projetos[area] = projeto;
  }
}

// 4. Grava (validando o formato antes). As vagas vão direto para o site; os roadmaps passam por revisão.
const agora = new Date().toISOString();

// Em quantas das vagas aprovadas cada ferramenta é citada (lê a descrição inteira, que não é guardada)
const descricoes = new Map(
  (brutas as { id?: number; description?: string }[]).map((b) => [b?.id, b?.description ?? ""]),
);
const contagem: VagasDaSemana["contagem"] = {};
for (const v of vagas) {
  for (const f of ferramentasNoTexto(`${v.titulo}\n${descricoes.get(v.id) ?? ""}`)) contagem[f] = (contagem[f] ?? 0) + 1;
}

const daSemana = esquemaDeVagasDaSemana.parse({ geradoEm: agora, fonte: "Portal Gupy", vagas, demanda, contagem });
writeFileSync(ARQUIVO_DE_VAGAS, JSON.stringify(daSemana, null, 2) + "\n");
console.log(`Gravado ${ARQUIVO_DE_VAGAS}: ${daSemana.vagas.length} vagas`);

if (config) {
  const roadmaps = esquemaDeRoadmaps.parse({ geradoEm: agora, trilhas, projetos });
  writeFileSync(ARQUIVO_DE_ROADMAPS, JSON.stringify(roadmaps, null, 2) + "\n");
  console.log(
    `Gravado ${ARQUIVO_DE_ROADMAPS}: ${Object.values(roadmaps.trilhas).reduce((n, t) => n + Object.keys(t ?? {}).length, 0)} trilhas, ${Object.keys(roadmaps.projetos).length} projetos (aguardando revisão)`,
  );
}
