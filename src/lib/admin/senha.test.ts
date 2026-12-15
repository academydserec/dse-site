import { describe, expect, it } from "vitest";
import { conferirSenha, gerarHash, problemaDaSenha } from "./senha";

describe("senha", () => {
  it("gera um hash no formato esperado e confere a senha certa", async () => {
    const hash = await gerarHash("uma senha bem comprida");
    expect(hash).toMatch(/^scrypt\$32768\$8\$3\$[\w-]+\$[\w-]+$/);
    expect(hash).not.toContain("uma senha");
    expect(await conferirSenha("uma senha bem comprida", hash)).toBe(true);
  });

  it("recusa senha errada e hash malformado", async () => {
    const hash = await gerarHash("uma senha bem comprida");
    expect(await conferirSenha("outra senha bem comprida", hash)).toBe(false);
    expect(await conferirSenha("x", "lixo")).toBe(false);
    expect(await conferirSenha("x", "scrypt$1$2$3$4")).toBe(false);
    expect(await conferirSenha("x", "md5$32768$8$3$aaaa$bbbb")).toBe(false);
  });

  it("usa um sal diferente a cada hash", async () => {
    const [a, b] = await Promise.all([gerarHash("mesma senha longa"), gerarHash("mesma senha longa")]);
    expect(a).not.toBe(b);
  });

  it("valida o tamanho e a variedade da senha", () => {
    expect(problemaDaSenha("curta")).toContain("12");
    expect(problemaDaSenha("a".repeat(129))).toContain("128");
    expect(problemaDaSenha("aaaaaaaaaaaaaaaa")).toContain("repetitiva");
    expect(problemaDaSenha("uma senha forte e longa")).toBeNull();
  });
});
