import { describe, expect, it } from "vitest";
import { validarSubmissao } from "./validacao";

const valida = {
  nome: "Pessoa de Teste",
  email: "  Pessoa@Exemplo.COM ",
  telefone: "",
  linkedinUrl: "",
  githubUrl: "",
  titulo: "  Um título  ",
  forma: "resumo",
  resumo: "Primeira linha\r\nSegunda linha",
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
  it("aceita título e resumo, e normaliza os campos", () => {
    const resultado = validar();
    expect(resultado.ok && resultado.submissao).toMatchObject({
      email: "pessoa@exemplo.com",
      titulo: "Um título",
      resumo: "Primeira linha\nSegunda linha",
      textoUrl: null,
      telefone: null,
      linkedinUrl: null,
      githubUrl: null,
    });
  });

  it("aceita o GitHub apenas de github.com", () => {
    expect(camposComErro({ githubUrl: "https://github.com/pessoa" })).toEqual([]);
    for (const githubUrl of ["https://github.com.evil.test/x", "https://gitlab.com/x", "Pessoa Silva"]) {
      expect(camposComErro({ githubUrl })).toEqual(["githubUrl"]);
    }
  });

  it("completa o endereço em vez de recusar: http, sem https, ou só @usuario", () => {
    for (const githubUrl of ["http://github.com/x", "github.com/x", "@x", "x"]) {
      expect(camposComErro({ githubUrl })).toEqual([]);
    }
    expect(camposComErro({ linkedinUrl: "linkedin.com/in/maria" })).toEqual([]);
    expect(camposComErro({ forma: "link", link: "docs.google.com/document/d/1" })).toEqual([]);
  });

  it("aceita telefones com DDD em formatos comuns", () => {
    for (const telefone of ["(81) 91234-5678", "81912345678", "+55 81 91234-5678", "081 3333-4444"]) {
      expect(camposComErro({ telefone })).toEqual([]);
    }
  });

  it("recusa telefones inválidos", () => {
    for (const telefone of ["123", "abc", "(81) 9123", "81 91234-5678 ramal 9", "9".repeat(16), "81<script>"]) {
      expect(camposComErro({ telefone })).toEqual(["telefone"]);
    }
  });

  it("aceita um link e descarta o resumo digitado, mantendo o título", () => {
    const resultado = validar({
      forma: "link",
      link: "https://docs.google.com/document/d/abc",
      resumo: "sobra",
    });
    expect(resultado.ok && resultado.submissao).toMatchObject({
      titulo: "Um título",
      resumo: null,
      textoUrl: "https://docs.google.com/document/d/abc",
    });
  });

  it("exige título e o conteúdo da forma escolhida", () => {
    expect(camposComErro({ titulo: " " })).toEqual(["titulo"]);
    expect(camposComErro({ resumo: " " })).toEqual(["resumo"]);
    expect(camposComErro({ forma: "link", link: "" })).toEqual(["link"]);
  });

  it("recusa links que não sejam https ou tragam senha", () => {
    for (const link of ["javascript:alert(1)", "https://a:b@exemplo.test/x", "meu documento"]) {
      expect(camposComErro({ forma: "link", link })).toEqual(["link"]);
    }
  });

  it("limita o nome a 80 caracteres", () => {
    expect(camposComErro({ nome: "a".repeat(80) })).toEqual([]);
    expect(camposComErro({ nome: "a".repeat(81) })).toEqual(["nome"]);
  });

  it("explica o erro quando o e-mail não tem @", () => {
    for (const [email, trecho] of [
      ["semarroba", "precisa conter @"],
      ["pessoa@exemplo", "e-mail válido"],
      ["", "Informe o seu e-mail"],
    ]) {
      const resultado = validar({ email });
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.erros.email).toContain(trecho);
    }
  });

  it("exige maioridade e as duas autorizações", () => {
    expect(camposComErro({ maiorDeIdade: "", autorizaDados: "", autorizaTexto: "" })).toEqual([
      "autorizaDados",
      "autorizaTexto",
      "maiorDeIdade",
    ]);
  });

  it("limita o tamanho do título e do resumo e aceita apenas LinkedIn no perfil", () => {
    expect(camposComErro({ titulo: "a".repeat(161), resumo: "a".repeat(2001) })).toEqual([
      "resumo",
      "titulo",
    ]);
    expect(camposComErro({ linkedinUrl: "https://linkedin.com.evil.test/x" })).toEqual([
      "linkedinUrl",
    ]);
  });
});
