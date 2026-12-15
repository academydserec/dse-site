import type { AREAS } from "./opcoes";

/** Área de estudo mais próxima do título da vaga. */
export function areaDaVaga(titulo: string): keyof typeof AREAS {
  if (/machine learning|\bml\b|\bia\b|intelig[eê]ncia artificial|\bllm\b/i.test(titulo)) return "ia";
  if (/engenh|engineer|pipeline|\betl\b|dados [ií]a/i.test(titulo) && !/cientista/i.test(titulo)) return "engenharia_de_dados";
  if (/cientista|scientist|ci[eê]ncia/i.test(titulo)) return "ciencia_de_dados";
  return "analise_de_dados";
}
