import { describe, expect, it } from "vitest";
import { normalizarEmailDigitado, sugerirEmail } from "./email";
import { formatarTelefone, posicaoDoCursor } from "./telefone";

describe("formatarTelefone", () => {
  it("formata celular e fixo enquanto digita", () => {
    expect(formatarTelefone("")).toBe("");
    expect(formatarTelefone("8")).toBe("(8");
    expect(formatarTelefone("81")).toBe("(81");
    expect(formatarTelefone("819")).toBe("(81) 9");
    expect(formatarTelefone("81912345")).toBe("(81) 91234-5");
    expect(formatarTelefone("81912345678")).toBe("(81) 91234-5678");
    expect(formatarTelefone("8133334444")).toBe("(81) 3333-4444");
  });

  it("aceita texto já formatado, com letras e sobra de dígitos", () => {
    expect(formatarTelefone("(81) 91234-5678")).toBe("(81) 91234-5678");
    expect(formatarTelefone("81 9abc1234-5678")).toBe("(81) 91234-5678");
    expect(formatarTelefone("819123456789")).toBe("(81) 91234-5678");
  });

  it("trata o código do país", () => {
    expect(formatarTelefone("+")).toBe("+");
    expect(formatarTelefone("+5581912345678")).toBe("+55 (81) 91234-5678");
    expect(formatarTelefone("+55")).toBe("+55");
    expect(formatarTelefone("+1 202 555 0123")).toBe("+12025550123");
  });

  it("gera texto que o servidor aceita (10 a 15 dígitos)", () => {
    for (const t of ["81912345678", "8133334444", "+5581912345678"]) {
      const digitos = formatarTelefone(t).replace(/\D/g, "").length;
      expect(digitos).toBeGreaterThanOrEqual(10);
      expect(digitos).toBeLessThanOrEqual(15);
    }
  });
});

describe("posicaoDoCursor", () => {
  it("fica depois do n-ésimo dígito", () => {
    expect(posicaoDoCursor("(81) 91234-5678", 0)).toBe(0);
    expect(posicaoDoCursor("(81) 91234-5678", 2)).toBe(3);
    expect(posicaoDoCursor("(81) 91234-5678", 3)).toBe(6);
    expect(posicaoDoCursor("(81) 91234-5678", 11)).toBe(15);
    expect(posicaoDoCursor("+55 (81) 91234-5678", 0)).toBe(1);
  });
});

describe("normalizarEmailDigitado", () => {
  it("tira espaços e passa para minúsculas", () => {
    expect(normalizarEmailDigitado(" Pessoa @Exemplo.COM ")).toBe("pessoa@exemplo.com");
  });
});

describe("sugerirEmail", () => {
  it("corrige erros de digitação de provedores comuns", () => {
    expect(sugerirEmail("ana@gmial.com")).toBe("ana@gmail.com");
    expect(sugerirEmail("ana@gmail.con")).toBe("ana@gmail.com");
    expect(sugerirEmail("ana@gmai.com")).toBe("ana@gmail.com");
    expect(sugerirEmail("Ana@Hotmial.com")).toBe("ana@hotmail.com");
    expect(sugerirEmail("ana@outlok.com")).toBe("ana@outlook.com");
    expect(sugerirEmail("ana@yahooo.com.br")).toBe("ana@yahoo.com.br");
  });

  it("não sugere quando o domínio está certo ou é outro", () => {
    for (const e of ["ana@gmail.com", "ana@ufpe.br", "ana@empresa.com.br", "ana@gmail.com.br", "semarroba", "@gmail.com"]) {
      expect(sugerirEmail(e)).toBeNull();
    }
  });
});

import { completarEndereco } from "./formulario";

describe("completarEndereco", () => {
  it("completa o https:// e troca http por https", () => {
    expect(completarEndereco("linkedin.com/in/maria")).toBe("https://linkedin.com/in/maria");
    expect(completarEndereco("www.linkedin.com/in/maria")).toBe("https://www.linkedin.com/in/maria");
    expect(completarEndereco("http://github.com/maria")).toBe("https://github.com/maria");
    expect(completarEndereco("  https://github.com/maria ")).toBe("https://github.com/maria");
  });

  it("no GitHub, aceita só o usuário (com ou sem @)", () => {
    expect(completarEndereco("@maria-silva", true)).toBe("https://github.com/maria-silva");
    expect(completarEndereco("maria", true)).toBe("https://github.com/maria");
    expect(completarEndereco("maria", false)).toBe("maria");
  });

  it("deixa como veio o que não parece endereço", () => {
    expect(completarEndereco("")).toBe("");
    expect(completarEndereco("meu perfil")).toBe("meu perfil");
    expect(completarEndereco("javascript:alert(1)")).toBe("javascript:alert(1)");
  });
});
