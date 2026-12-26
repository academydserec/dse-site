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
import { escolherGrupo, radiografar } from "../src/lib/vagas/radiografia";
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

// Texto de cada vaga (título e descrição), só para contar o que as vagas pedem; nada disso é guardado nem enviado à IA
const descricoes = new Map((brutas as { id?: number; description?: string }[]).map((b) => [b?.id, b?.description ?? ""]));
const textoDe = (v: (typeof vagas)[number]) => `${v.titulo}\n${descricoes.get(v.id) ?? ""}`;
const doNivel = (area: keyof typeof AREAS, nivel: keyof typeof NIVEIS_DE_TRILHA) =>
  daArea(area).filter((v) => (nivel === "junior" ? v.nivel === "Júnior" || v.nivel === "Estágio" : v.nivel === NIVEIS_DE_TRILHA[nivel].rotulo));
/** O que as vagas da área e do nível pedem, com contagens (usa a área ou todas as vagas se o nível tiver poucas). */
function radiografiaDe(area: keyof typeof AREAS, nivel: keyof typeof NIVEIS_DE_TRILHA) {
  const { grupo, escopo } = escolherGrupo(doNivel(area, nivel), daArea(area), vagas);
  return radiografar(grupo.map(textoDe), escopo);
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

const amostra = process.env.SEMANAL_AMOSTRA; // ex.: SEMANAL_AMOSTRA=ia/pleno: gera só essa trilha, mostra na tela e não grava nada
if (amostra) {
  const [a, n] = amostra.split("/") as [keyof typeof AREAS, keyof typeof NIVEIS_DE_TRILHA];
  if (!config || !Object.hasOwn(AREAS, a) || !Object.hasOwn(NIVEIS_DE_TRILHA, n)) throw new Error("Use SEMANAL_AMOSTRA=area/nivel e defina GROQ_API_KEY");
  const radiografia = radiografiaDe(a, n);
  console.log("RADIOGRAFIA:", JSON.stringify(radiografia));
  const t = await pedirTrilha({ area: a, nivel: NIVEIS_DE_TRILHA[n].estudo, horas: "3", objetivo: `Preparar-se para vagas ${NIVEIS_DE_TRILHA[n].rotulo} em ${AREAS[a]}.`, radiografia }, config);
  console.log(`TRILHA: ${t.titulo}\nRESUMO: ${t.resumo}`);
  t.etapas.forEach((e, i) => console.log(`  ${i + 1}. [${e.semanas}s] ${e.titulo}\n     porque: ${e.porque}\n     ferramentas: ${e.ferramentas.join(", ")}`));
  process.exit(0);
}

if (!config) {
  console.warn("GROQ_API_KEY ausente: trilhas e projetos não foram atualizados");
} else {
  for (const area of areas) {
    for (const nivel of niveis) {
      const { rotulo, estudo } = NIVEIS_DE_TRILHA[nivel];
      const radiografia = radiografiaDe(area, nivel);
      const objetivo = `Preparar-se para vagas ${rotulo} em ${AREAS[area]}, a partir do que as vagas desta semana pedem.`;
      const trilha = await comTentativas(`Trilha de ${AREAS[area]} (${rotulo})`, () =>
        pedirTrilha({ area, nivel: estudo, horas: "3", objetivo, radiografia }, config),
      );
      // A base é sempre a que NÓS calculamos, nunca algo que a IA tenha escrito
      if (trilha) (trilhas[area] ??= {})[nivel] = { ...trilha, base: radiografia };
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
const contagem: VagasDaSemana["contagem"] = {};
for (const v of vagas) {
  for (const f of ferramentasNoTexto(textoDe(v))) contagem[f] = (contagem[f] ?? 0) + 1;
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
