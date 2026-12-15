import { describe, expect, it } from "vitest";
import { montarEmail } from "./email";
import { validarPedido } from "./validacao";

const valido = {
  organizacao: "Empresa Exemplo",
  tipo: "empresa",
  contato: "Pessoa de Teste",
  email: "  Pessoa@Exemplo.COM ",
  telefone: "",
  site: "",
  mensagem: "Queremos apoiar os eventos.",
  autoriza: "on",
};

function validar(mudancas: Record<string, string> = {}) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries({ ...valido, ...mudancas })) dados.set(campo, valor);
  return validarPedido(dados);
}

const camposComErro = (mudancas: Record<string, string>) => {
  const resultado = validar(mudancas);
  return resultado.ok ? [] : Object.keys(resultado.erros).sort();
};

describe("validarPedido", () => {
  it("normaliza o e-mail e campos opcionais vazios", () => {
    const resultado = validar();
    expect(resultado.ok && resultado.pedido).toMatchObject({
      email: "pessoa@exemplo.com",
      telefone: null,
      site: null,
    });
  });

  it("aponta todos os problemas de uma vez", () => {
    expect(camposComErro({ organizacao: " ", email: "x", mensagem: "", autoriza: "" })).toEqual([
      "autoriza",
      "email",
      "mensagem",
      "organizacao",
    ]);
  });

  it("só aceita site com https e tipos conhecidos", () => {
    expect(camposComErro({ site: "meu instagram" })).toEqual(["site"]);
    expect(camposComErro({ site: "http://exemplo.test" })).toEqual([]); // vira https://
    expect(camposComErro({ site: "exemplo.test" })).toEqual([]); // ganha https://
    expect(camposComErro({ site: "https://instagram.com/exemplo" })).toEqual([]);
    expect(camposComErro({ tipo: "outro" })).toEqual(["tipo"]);
  });
});

describe("montarEmail", () => {
  it("junta os dados e permite responder à pessoa", () => {
    const resultado = validar();
    if (!resultado.ok) throw new Error("pedido deveria ser válido");
    const email = montarEmail(resultado.pedido);
    expect(email.assunto).toBe("Pedido de parceria: Empresa Exemplo");
    expect(email.responderPara).toBe("pessoa@exemplo.com");
    expect(email.texto).toContain("Queremos apoiar os eventos.");
    expect(email.texto).toContain("Telefone: não informado");
  });

  it("não deixa quebra de linha virar cabeçalho do e-mail", () => {
    const resultado = validar({ organizacao: "Empresa\r\nBcc: alguem@exemplo.test" });
    if (!resultado.ok) throw new Error("pedido deveria ser válido");
    expect(montarEmail(resultado.pedido).assunto).not.toMatch(/[\r\n]/);
  });
});
