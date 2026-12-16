import roadmaps from "@/data/roadmaps.json";
import vagas from "@/data/semanal.json";
import { esquemaDeRoadmaps, esquemaDeVagasDaSemana, ROADMAPS_VAZIOS, VAGAS_VAZIAS, type Semanal } from "./esquema";

/** As vagas da semana e os roadmaps publicados. Um arquivo inválido vira o estado "em breve", sem derrubar o outro. */
export function lerSemanal(): Semanal {
  const v = esquemaDeVagasDaSemana.safeParse(vagas);
  const r = esquemaDeRoadmaps.safeParse(roadmaps);
  if (!v.success) console.error("src/data/semanal.json inválido");
  if (!r.success) console.error("src/data/roadmaps.json inválido");
  const { trilhas, projetos } = r.success ? r.data : ROADMAPS_VAZIOS;
  return { ...(v.success ? v.data : VAGAS_VAZIAS), trilhas, projetos };
}
