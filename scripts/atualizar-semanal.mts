/**
 * Rotina semanal (GitHub Actions): busca as vagas na Gupy, valida, calcula as ferramentas mais pedidas e
 * gera, com IA, uma trilha de estudo por área, igual para todas as pessoas. Grava src/data/semanal.json,
 * que o site lê. Se algo falhar, o que já estava publicado continua valendo.
 *
 * Uso: npx tsx scripts/atualizar-semanal.mts   (GROQ_API_KEY é opcional: sem ela, só as vagas se atualizam)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { lerConfigGroq } from "../src/lib/env";
import { esquemaSemanal, SEMANAL_VAZIO, type Semanal } from "../src/lib/semanal/esquema";
import { AREAS } from "../src/lib/trilhas/opcoes";
import { FalhaDaIA, pedirTrilha } from "../src/lib/trilhas/groq";
import { areaDaVaga } from "../src/lib/trilhas/vaga";
import { buscarVagasNaGupy } from "../src/lib/vagas/buscar";
import { tratarVagas } from "../src/lib/vagas/tratar";

const ARQUIVO = "src/data/semanal.json";
const MINIMO_DE_VAGAS = 5;
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

function anterior(): Semanal {
  if (!existsSync(ARQUIVO)) return SEMANAL_VAZIO;
  const lido = esquemaSemanal.safeParse(JSON.parse(readFileSync(ARQUIVO, "utf8")));
  return lido.success ? lido.data : SEMANAL_VAZIO;
}

const areas = Object.keys(AREAS) as (keyof typeof AREAS)[];
const antes = anterior();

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
const geral = maisPedidas(vagas);
const demanda: Semanal["demanda"] = {};
for (const area of areas) {
  const daArea = vagas.filter((v) => areaDaVaga(v.titulo) === area);
  demanda[area] = daArea.length >= 3 ? maisPedidas(daArea) : geral;
}

// 3. Uma trilha por área, geral e igual para todas as pessoas
const trilhas: Semanal["trilhas"] = { ...antes.trilhas };
const config = lerConfigGroq();
if (!config) {
  console.warn("GROQ_API_KEY ausente: as trilhas não foram atualizadas");
} else {
  for (const area of areas) {
    const objetivo = `Ficar pronto para a primeira vaga na área. Ferramentas mais pedidas nas vagas desta semana: ${(demanda[area] ?? []).join(", ")}.`;
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      try {
        trilhas[area] = await pedirTrilha({ area, nivel: "basico", horas: "6", objetivo }, config);
        console.log(`Trilha de ${AREAS[area]}: ok (${trilhas[area]?.etapas.length} etapas)`);
        break;
      } catch (falha) {
        const ocupada = falha instanceof FalhaDaIA && falha.motivo === "ocupada";
        console.warn(`Trilha de ${AREAS[area]}: falhou (${falha instanceof FalhaDaIA ? falha.motivo : "erro"})${tentativa < 2 ? ", tentando de novo" : ", mantendo a anterior"}`);
        await dormir(ocupada ? 30_000 : 5_000);
      }
    }
    await dormir(4_000); // folga entre as chamadas, por causa do limite por minuto da IA
  }
}

// 4. Grava (validando o formato final antes)
const novo = esquemaSemanal.parse({
  geradoEm: new Date().toISOString(),
  fonte: "Portal Gupy",
  vagas,
  demanda,
  trilhas,
});
writeFileSync(ARQUIVO, JSON.stringify(novo, null, 2) + "\n");
console.log(`Gravado ${ARQUIVO}: ${novo.vagas.length} vagas, ${Object.keys(novo.trilhas).length} trilhas`);
