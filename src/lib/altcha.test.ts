import { solveChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import { beforeAll, describe, expect, it } from "vitest";
import { criarBancoDeTeste } from "../test/banco";
import { conferirSolucao, criarDesafio } from "./altcha";

const segredo = "segredo-de-teste-com-mais-de-32-caracteres";

let db: Awaited<ReturnType<typeof criarBancoDeTeste>>;
beforeAll(async () => {
  db = await criarBancoDeTeste();
}, 30_000);

async function resolver() {
  const challenge = await criarDesafio(segredo, 10);
  const solution = await solveChallenge({ challenge, deriveKey });
  return btoa(JSON.stringify({ challenge, solution }));
}

describe("conferirSolucao", () => {
  it("aceita uma solução uma única vez", async () => {
    const conteudo = await resolver();
    expect(await conferirSolucao(db, segredo, conteudo)).toBe(true);
    expect(await conferirSolucao(db, segredo, conteudo)).toBe(false);
  });

  it("rejeita ausência, lixo e outro segredo", async () => {
    expect(await conferirSolucao(db, segredo, null)).toBe(false);
    expect(await conferirSolucao(db, segredo, "lixo")).toBe(false);
    expect(await conferirSolucao(db, `${segredo}-outro`, await resolver())).toBe(false);
  });
});
