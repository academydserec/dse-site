// PROVISÓRIO: os textos e a base legal dependem de validação jurídica.
// Alterou um texto? Mude também a versão, que fica registrada no consentimento.
export const AVISO_DADOS = {
  versao: "call4papers-dados-rascunho-1",
  texto:
    "Autorizo a DSE a armazenar os meus dados pessoais (nome, e-mail e LinkedIn) para avaliar " +
    "a minha submissão e entrar em contato comigo sobre ela.",
};

export const AVISO_TEXTO = {
  versao: "call4papers-texto-rascunho-1",
  texto:
    "Autorizo a DSE a acessar o texto enviado, ou o documento do link, e a usá-lo apenas " +
    "para avaliar a minha submissão.",
};

export const LIMITES = {
  nome: 120,
  email: 254,
  linkedinUrl: 200,
  githubUrl: 200,
  texto: 20000,
  link: 500,
} as const;
