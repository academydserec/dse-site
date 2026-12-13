import { describe, expect, it } from "vitest";
import { validarProposta } from "./validacao";

const valida = {
  tipo: "palestrar",
  nome: "Pessoa de Teste",
  email: "  Pessoa@Exemplo.COM ",
  linkedinUrl: "",
  nivel: "pleno",
  area: "ia",
  formato: "palestra",
  titulo: "Um título",
  resumo: "Primeira linha\r\nSegunda linha",
  maiorDeIdade: "on",
  consentimento: "on",
};

function validar(mudancas: Record<string, string> = {}) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries({ ...valida, ...mudancas })) {
    dados.set(campo, valor);
  }
  return validarProposta(dados);
}

const camposComErro = (mudancas: Record<string, string>) => {
  const resultado = validar(mudancas);
  return resultado.ok ? [] : Object.keys(resultado.erros).sort();
};

describe("validarProposta", () => {
  it("normaliza e-mail, quebras de linha e campos vazios", () => {
    const resultado = validar();
    expect(resultado.ok && resultado.proposta).toMatchObject({
      email: "pessoa@exemplo.com",
      resumo: "Primeira linha\nSegunda linha",
      linkedinUrl: null,
      cidadeUf: null,
    });
  });

  it("aponta todos os problemas de uma vez", () => {
    expect(camposComErro({ nome: " ", email: "x", formato: "", titulo: "" })).toEqual([
      "email",
      "formato",
      "nome",
      "titulo",
    ]);
  });

  it("exige maioridade e consentimento", () => {
    expect(camposComErro({ maiorDeIdade: "", consentimento: "" })).toEqual([
      "consentimento",
      "maiorDeIdade",
    ]);
  });

  it("limita o tamanho dos textos", () => {
    expect(camposComErro({ titulo: "a".repeat(161), resumo: "a".repeat(4001) })).toEqual([
      "resumo",
      "titulo",
    ]);
  });

  it("aceita apenas perfil do LinkedIn com https", () => {
    for (const linkedinUrl of ["javascript:alert(1)", "https://linkedin.com.evil.test/x"]) {
      expect(camposComErro({ linkedinUrl })).toEqual(["linkedinUrl"]);
    }
    expect(camposComErro({ linkedinUrl: "https://www.linkedin.com/in/teste" })).toEqual([]);
  });

  it("descarta formato e disponibilidade de quem só sugere um tema", () => {
    const resultado = validar({ tipo: "sugerir_tema", disponibilidade: "sempre" });
    expect(resultado.ok && resultado.proposta).toMatchObject({
      formato: null,
      disponibilidade: null,
    });
  });
});
