// Rótulos das opções do formulário. Os tipos vêm do schema, então um valor novo
// no banco sem rótulo aqui quebra a checagem de tipos.
import type * as schema from "../../db/schema";

type Valor<T extends { enumValues: readonly string[] }> = T["enumValues"][number];

export const TIPOS: Record<Valor<typeof schema.tipoProposta>, string> = {
  palestrar: "Quero palestrar",
  sugerir_tema: "Quero sugerir um tema",
};

export const NIVEIS: Record<Valor<typeof schema.nivelPalestrante>, string> = {
  iniciante: "Iniciante",
  pleno: "Pleno",
  senior: "Sênior",
};

export const AREAS: Record<Valor<typeof schema.areaProposta>, string> = {
  engenharia_de_dados: "Engenharia de dados",
  analise_de_dados: "Análise de dados",
  ciencia_de_dados: "Ciência de dados",
  ia: "Inteligência artificial",
  carreira: "Carreira",
};

export const FORMATOS: Record<Valor<typeof schema.formatoProposta>, string> = {
  palestra: "Palestra",
  workshop: "Workshop",
  painel: "Painel",
};

export const LIMITES = {
  nome: 80,
  email: 254,
  linkedinUrl: 200,
  cidadeUf: 80,
  disponibilidade: 300,
  titulo: 160,
  resumo: 2000,
} as const;

// PROVISÓRIO: o texto e a base legal dependem de validação jurídica.
// Alterou o texto? Mude também a versão, que fica registrada no consentimento.
export const AVISO_DE_PRIVACIDADE = {
  versao: "spotlight-rascunho-2",
  texto:
    "Autorizo a DSE a armazenar os meus dados pessoais (nome, e-mail, LinkedIn e cidade) para " +
    "avaliar a minha proposta e entrar em contato comigo sobre ela.",
};

// Opcional: só vira registro de consentimento se a pessoa marcar
export const AVISO_NOVIDADES = {
  versao: "spotlight-novidades-rascunho-1",
  texto: "Quero receber novidades de eventos e cursos da DSE por e-mail (opcional).",
};
