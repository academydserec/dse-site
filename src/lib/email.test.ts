import { describe, expect, it } from "vitest";
import { mensagemDeEmail } from "./email";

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
