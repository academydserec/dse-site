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

  it("limita o nome a 80 caracteres", () => {
    expect(camposComErro({ nome: "a".repeat(80) })).toEqual([]);
    expect(camposComErro({ nome: "a".repeat(81) })).toEqual(["nome"]);
  });

  it("aceita cidade com ou sem UF e recusa números, símbolos e UF inexistente", () => {
    for (const cidadeUf of ["Recife", "Recife - PE", "recife/pe", "São José do Rio Preto, SP", "Olinda-PE"]) {
      expect(camposComErro({ cidadeUf })).toEqual([]);
    }
    for (const cidadeUf of ["Recife - XX", "Recife 123", "R", "<script>", "Recife - PEE", "1234"]) {
      expect(camposComErro({ cidadeUf })).toEqual(["cidadeUf"]);
    }
  });

  it("novidades por e-mail é opcional: marcado vira true, ausente vira false", () => {
    const sem = validar();
    expect(sem.ok && sem.proposta.novidades).toBe(false);
    const com = validar({ novidades: "on" });
    expect(com.ok && com.proposta.novidades).toBe(true);
  });

  it("explica o erro de e-mail sem @", () => {
    const r = validar({ email: "semarroba" });
    expect(!r.ok && r.erros.email).toContain("precisa conter @");
  });

  it("recusa tipo, nível, área e formato desconhecidos", () => {
    expect(camposComErro({ tipo: "outro", nivel: "mestre", area: "culinaria" })).toEqual([
      "area",
      "nivel",
      "tipo",
    ]);
    expect(camposComErro({ formato: "show" })).toEqual(["formato"]);
  });

  it("exige maioridade e consentimento", () => {
    expect(camposComErro({ maiorDeIdade: "", consentimento: "" })).toEqual([
      "consentimento",
      "maiorDeIdade",
    ]);
  });

  it("limita o tamanho dos textos", () => {
    expect(camposComErro({ titulo: "a".repeat(161), resumo: "a".repeat(2001) })).toEqual([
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
