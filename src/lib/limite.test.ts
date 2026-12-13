import { sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../db/schema";
import { criarBancoDeTeste } from "../test/banco";
import { ipDoCliente, permitirAcesso } from "./limite";

let db: Awaited<ReturnType<typeof criarBancoDeTeste>>;
beforeAll(async () => {
  db = await criarBancoDeTeste();
}, 30_000);
beforeEach(async () => {
  await db.delete(schema.limiteAcesso);
});

const regra = { escopo: "teste", maximo: 2, janelaMs: 60 * 60 * 1000 };

describe("permitirAcesso", () => {
  it("bloqueia além do máximo, por chave", async () => {
    const resultados = [
      await permitirAcesso(db, { ...regra, chave: "a" }),
      await permitirAcesso(db, { ...regra, chave: "a" }),
      await permitirAcesso(db, { ...regra, chave: "a" }),
      await permitirAcesso(db, { ...regra, chave: "b" }),
    ];
    expect(resultados).toEqual([true, true, false, true]);
  });

  it("separa os escopos", async () => {
    await permitirAcesso(db, { ...regra, chave: "a", maximo: 1 });
    expect(await permitirAcesso(db, { ...regra, escopo: "outro", chave: "a", maximo: 1 })).toBe(true);
  });

  it("libera quando os acessos saem da janela", async () => {
    await db.insert(schema.limiteAcesso).values([
      { escopo: "teste", chave: "a", criadoEm: sql`now() - interval '2 hours'` as never },
      { escopo: "teste", chave: "a", criadoEm: sql`now() - interval '2 hours'` as never },
    ]);
    expect(await permitirAcesso(db, { ...regra, chave: "a" })).toBe(true);
  });

  it("não deixa passar acessos simultâneos além do máximo", async () => {
    const resultados = await Promise.all(
      Array.from({ length: 6 }, () => permitirAcesso(db, { ...regra, chave: "a" })),
    );
    expect(resultados.filter(Boolean)).toHaveLength(2);
  });
});

describe("ipDoCliente", () => {
  it("em servidor próprio, usa o valor acrescentado pelo proxy", () => {
    const cabecalhos = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" });
    expect(ipDoCliente(cabecalhos, {})).toBe("2.2.2.2");
    expect(ipDoCliente(new Headers(), {})).toBe("desconhecido");
  });

  it("na Vercel, usa o cabeçalho da própria Vercel", () => {
    const cabecalhos = new Headers({
      "x-vercel-forwarded-for": "3.3.3.3",
      "x-forwarded-for": "9.9.9.9, 3.3.3.3",
    });
    expect(ipDoCliente(cabecalhos, { VERCEL: "1" })).toBe("3.3.3.3");
  });

  it("fora da Vercel, ignora o cabeçalho que o visitante poderia forjar", () => {
    const cabecalhos = new Headers({
      "x-vercel-forwarded-for": "6.6.6.6",
      "x-forwarded-for": "2.2.2.2",
    });
    expect(ipDoCliente(cabecalhos, {})).toBe("2.2.2.2");
  });
});
