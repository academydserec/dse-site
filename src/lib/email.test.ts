import { describe, expect, it } from "vitest";
import { mensagemDeEmail, sugerirEmail } from "./email";

describe("mensagemDeEmail", () => {
  it("aceita e-mails comuns", () => {
    for (const e of ["pessoa@exemplo.com", "a+b@sub.exemplo.com.br", "  pessoa@exemplo.com "]) {
      expect(mensagemDeEmail(e)).toBeNull();
    }
  });

  it("avisa quando falta o @", () => {
    expect(mensagemDeEmail("pessoaexemplo.com")).toContain("precisa conter @");
  });

  it("avisa de e-mail vazio, incompleto ou longo demais", () => {
    expect(mensagemDeEmail("   ")).toContain("Informe o seu e-mail");
    expect(mensagemDeEmail("pessoa@")).toContain("e-mail válido");
    expect(mensagemDeEmail("pessoa@exemplo")).toContain("e-mail válido");
    expect(mensagemDeEmail(`${"a".repeat(250)}@exemplo.com`)).toContain("longo demais");
  });
});

describe("sugerirEmail: final do endereço", () => {
  it("corrige o final errado em qualquer domínio", () => {
    expect(sugerirEmail("maria@ifos.con")).toBe("maria@ifos.com");
    expect(sugerirEmail("maria@empresa.comm")).toBe("maria@empresa.com");
    expect(sugerirEmail("maria@empresa.combr")).toBe("maria@empresa.com.br");
    expect(sugerirEmail("maria@gmail.con")).toBe("maria@gmail.com");
  });

  it("não mexe no que está certo", () => {
    expect(sugerirEmail("maria@ifos.com")).toBeNull();
    expect(sugerirEmail("maria@empresa.com.br")).toBeNull();
  });
});
