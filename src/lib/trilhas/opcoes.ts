export const AREAS = {
  engenharia_de_dados: "Engenharia de Dados",
  analise_de_dados: "Análise de Dados",
  ciencia_de_dados: "Ciência de Dados",
  ia: "Inteligência Artificial",
} as const;

export const NIVEIS = {
  basico: "Básico (estou começando)",
  intermediario: "Intermediário (já faço alguns projetos)",
  avancado: "Avançado (quero me aprofundar)",
} as const;

/** Níveis das trilhas publicadas toda semana, com o nível de estudo correspondente no pedido à IA. */
export const NIVEIS_DE_TRILHA = {
  junior: { rotulo: "Júnior", estudo: "basico" },
  pleno: { rotulo: "Pleno", estudo: "intermediario" },
  senior: { rotulo: "Sênior", estudo: "avancado" },
} as const;

export const HORAS = { "3": "Até 3 horas", "6": "Cerca de 6 horas", "10": "10 horas ou mais" } as const;

export const LIMITES = { objetivo: 300 } as const;

export const AVISO_DA_IA =
  "O que você escrever no objetivo é enviado à Groq (serviço de IA) para montar a trilha. Não informe dados pessoais. A trilha é gerada por IA: confira as ferramentas e os projetos antes de seguir.";
