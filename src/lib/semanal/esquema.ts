import { z } from "zod";
import { AREAS, NIVEIS_DE_TRILHA } from "../trilhas/opcoes";
import { esquemaDeProjeto, esquemaDeTrilha } from "../trilhas/trilha";

const areas = Object.keys(AREAS) as [keyof typeof AREAS, ...(keyof typeof AREAS)[]];

const niveis = Object.keys(NIVEIS_DE_TRILHA) as [keyof typeof NIVEIS_DE_TRILHA, ...(keyof typeof NIVEIS_DE_TRILHA)[]];

const vaga = z.object({
  id: z.number().int().positive(),
  titulo: z.string().min(1).max(140),
  empresa: z.string().max(80),
  local: z.string().max(80),
  nivel: z.enum(["Estágio", "Júnior", "Pleno", "Sênior", "Não informado"]),
  stack: z.array(z.string().max(30)).max(4),
  url: z.url({ protocol: /^https$/ }).refine((u) => new URL(u).hostname.endsWith("gupy.io"), "só links da Gupy"),
  publicadaEm: z.string().nullable(),
});

/**
 * A rotina semanal produz dois arquivos:
 * - vagas (publicadas automaticamente): as vagas da Gupy já validadas, as ferramentas mais pedidas e em quantas
 *   vagas cada uma aparece;
 * - roadmaps (só entram depois de revisados pela equipe): as trilhas por área e nível e as ideias de projeto.
 */
export const esquemaDeVagasDaSemana = z.object({
  geradoEm: z.string().nullable(),
  fonte: z.string(),
  vagas: z.array(vaga),
  demanda: z.partialRecord(z.enum(areas), z.partialRecord(z.enum(niveis), z.array(z.string()))),
  contagem: z.record(z.string(), z.number().int().nonnegative()),
});

export const esquemaDeRoadmaps = z.object({
  geradoEm: z.string().nullable(),
  trilhas: z.partialRecord(z.enum(areas), z.partialRecord(z.enum(niveis), esquemaDeTrilha)),
  projetos: z.partialRecord(z.enum(areas), esquemaDeProjeto),
});

export type VagasDaSemana = z.output<typeof esquemaDeVagasDaSemana>;
export type Roadmaps = z.output<typeof esquemaDeRoadmaps>;
/** O que o site lê: as vagas da semana e os roadmaps publicados. */
export type Semanal = VagasDaSemana & Pick<Roadmaps, "trilhas" | "projetos">;

export const VAGAS_VAZIAS: VagasDaSemana = { geradoEm: null, fonte: "Portal Gupy", vagas: [], demanda: {}, contagem: {} };
export const ROADMAPS_VAZIOS: Roadmaps = { geradoEm: null, trilhas: {}, projetos: {} };
