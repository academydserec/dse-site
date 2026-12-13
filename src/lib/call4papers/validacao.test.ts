import { describe, expect, it } from "vitest";
import { validarSubmissao } from "./validacao";

const valida = {
  nome: "Pessoa de Teste",
  email: "  Pessoa@Exemplo.COM ",
  linkedinUrl: "",
  githubUrl: "",
  forma: "texto",
  texto: "Primeira linha\r\nSegunda linha",
  link: "",
  maiorDeIdade: "on",
  autorizaDados: "on",
  autorizaTexto: "on",
};

function validar(mudancas: Record<string, string> = {}) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries({ ...valida, ...mudancas })) {
    dados.set(campo, valor);
  }
  return validarSubmissao(dados);
}

const camposComErro = (mudancas: Record<string, string>) => {
  const resultado = validar(mudancas);
  return resultado.ok ? [] : Object.keys(resultado.erros).sort();
};

describe("validarSubmissao", () => {
  it("aceita o texto por extenso e normaliza os campos", () => {
    const resultado = validar();
    expect(resultado.ok && resultado.submissao).toMatchObject({
      email: "pessoa@exemplo.com",
      texto: "Primeira linha\nSegunda linha",
      textoUrl: null,
      linkedinUrl: null,
      githubUrl: null,
    });
  });

  it("aceita o GitHub apenas de github.com", () => {
    expect(camposComErro({ githubUrl: "https://github.com/pessoa" })).toEqual([]);
    for (const githubUrl of ["https://github.com.evil.test/x", "http://github.com/x", "pessoa"]) {
      expect(camposComErro({ githubUrl })).toEqual(["githubUrl"]);
    }
  });

  it("aceita um link e descarta o texto digitado", () => {
    const resultado = validar({
      forma: "link",
      link: "https://docs.google.com/document/d/abc",
      texto: "sobra",
    });
    expect(resultado.ok && resultado.submissao).toMatchObject({
      texto: null,
      textoUrl: "https://docs.google.com/document/d/abc",
    });
  });

  it("exige o conteúdo da forma escolhida", () => {
    expect(camposComErro({ texto: " " })).toEqual(["texto"]);
    expect(camposComErro({ forma: "link", link: "" })).toEqual(["link"]);
  });

  it("recusa links que não sejam https ou tragam senha", () => {
    for (const link of ["http://exemplo.test/doc", "javascript:alert(1)", "https://a:b@exemplo.test/x"]) {
      expect(camposComErro({ forma: "link", link })).toEqual(["link"]);
    }
  });

  it("exige maioridade e as duas autorizações", () => {
    expect(camposComErro({ maiorDeIdade: "", autorizaDados: "", autorizaTexto: "" })).toEqual([
      "autorizaDados",
      "autorizaTexto",
      "maiorDeIdade",
    ]);
  });

  it("limita o tamanho do texto e aceita apenas LinkedIn no perfil", () => {
    expect(camposComErro({ texto: "a".repeat(20001) })).toEqual(["texto"]);
    expect(camposComErro({ linkedinUrl: "https://linkedin.com.evil.test/x" })).toEqual([
      "linkedinUrl",
    ]);
  });
});
