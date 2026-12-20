import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import { entrarComGoogle } from "../conta/usuarios";
import { exibirContagem, lerImpacto } from "./impacto";

describe("exibirContagem", () => {
  it("esconde o número exato quando são poucas pessoas", () => {
    expect([0, 1, 4, 5, 1234, -3].map(exibirContagem)).toEqual(["0", "menos de 5", "menos de 5", "5", "1.234", "0"]);
  });
});

describe("lerImpacto", () => {
  let db: Awaited<ReturnType<typeof criarBancoDeTeste>>;
  beforeEach(async () => {
    db = await criarBancoDeTeste();
  });

  it("devolve zeros num banco vazio", async () => {
    expect(await lerImpacto(db)).toEqual({ pessoas: 0, trilhasSeguidas: 0, etapasConcluidas: 0, projetosRegistrados: 0, vagasSalvas: 0, propostasRecebidas: 0 });
  });

  it("soma pessoas, trilhas, etapas e projetos de todas as pessoas", async () => {
    for (const n of [1, 2]) {
      const r = await entrarComGoogle(db, { sub: `g-${n}`, email: `p${n}@exemplo.com`, nome: `P${n}` }, true);
      if (!r.ok) throw new Error("falhou");
      await db.insert(schema.trilhaSalva).values({
        usuarioId: r.usuarioId, area: "ia", titulo: "T",
        conteudo: { etapas: [{}, {}, {}], concluidas: n === 1 ? [0, 1] : [0], repositorios: n === 1 ? { "0": "https://github.com/a/b" } : {} },
      });
    }
    // uma trilha antiga, sem progresso guardado, não pode quebrar a soma
    const [u] = await db.select().from(schema.usuario).limit(1);
    await db.insert(schema.trilhaSalva).values({ usuarioId: u.id, area: "ia", titulo: "Antiga", conteudo: { etapas: [] } });
    expect(await lerImpacto(db)).toMatchObject({ pessoas: 2, trilhasSeguidas: 3, etapasConcluidas: 3, projetosRegistrados: 1 });
  });
});
