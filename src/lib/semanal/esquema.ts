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
 * O que a rotina semanal produz e o site lê: as vagas da Gupy já validadas, as ferramentas mais pedidas
 * por área e uma trilha de estudo (gerada por IA) por área, igual para todas as pessoas.
 */
export const esquemaSemanal = z.object({
  geradoEm: z.string().nullable(),
  fonte: z.string(),
  vagas: z.array(vaga),
  demanda: z.partialRecord(z.enum(areas), z.partialRecord(z.enum(niveis), z.array(z.string()))),
  trilhas: z.partialRecord(z.enum(areas), z.partialRecord(z.enum(niveis), esquemaDeTrilha)),
  projetos: z.partialRecord(z.enum(areas), esquemaDeProjeto),
});

export type Semanal = z.output<typeof esquemaSemanal>;

export const SEMANAL_VAZIO: Semanal = { geradoEm: null, fonte: "Portal Gupy", vagas: [], demanda: {}, trilhas: {}, projetos: {} };
