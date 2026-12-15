// Usa o PGlite (PostgreSQL embutido) com as migrações reais, sem precisar de Docker.
import { PGlite } from "@electric-sql/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { AVISO_DADOS, AVISO_TEXTO } from "./avisos";
import { gravarSubmissao } from "./gravar";
import type { Submissao } from "./validacao";

const banco = drizzle(new PGlite(), { schema });
const db = banco as unknown as NodePgDatabase<typeof schema>;

const submissao: Submissao = {
  nome: "Pessoa de Teste",
  email: "pessoa@exemplo.test",
  linkedinUrl: null,
  telefone: "(81) 91234-5678",
  githubUrl: null,
  titulo: "Um título",
  resumo: "Um resumo",
  textoUrl: null,
  maiorDeIdade: true,
  autorizaDados: true,
  autorizaTexto: true,
};

beforeAll(() => migrate(banco, { migrationsFolder: "drizzle" }), 30_000);
beforeEach(async () => {
  await db.delete(schema.submissaoCall4papers);
  await db.delete(schema.consentimento);
});

describe("gravarSubmissao", () => {
  it("grava a submissão ligada às duas autorizações", async () => {
    await gravarSubmissao(db, submissao, "pgday-recife-2027");

    const aceites = await db.select().from(schema.consentimento);
    const [gravada] = await db.select().from(schema.submissaoCall4papers);
    const porFinalidade = Object.fromEntries(aceites.map((a) => [a.finalidade, a]));
    expect(porFinalidade.avaliar_proposta).toMatchObject({
      origem: "call4papers",
      versaoDoTexto: AVISO_DADOS.versao,
    });
    expect(porFinalidade.acesso_ao_texto.versaoDoTexto).toBe(AVISO_TEXTO.versao);
    expect(gravada).toMatchObject({
      chamada: "pgday-recife-2027",
      titulo: "Um título",
      texto: "Um resumo",
      telefone: "(81) 91234-5678",
      status: "enviada",
      consentimentoDadosId: porFinalidade.avaliar_proposta.id,
      consentimentoTextoId: porFinalidade.acesso_ao_texto.id,
    });
  });

  it("aceita o link no lugar do texto e reaproveita as autorizações", async () => {
    await gravarSubmissao(db, submissao, "pgday-recife-2027");
    await gravarSubmissao(
      db,
      { ...submissao, resumo: null, textoUrl: "https://github.com/pessoa/texto" },
      "pgday-recife-2027",
    );

    expect(await db.select().from(schema.consentimento)).toHaveLength(2);
    expect(await db.select().from(schema.submissaoCall4papers)).toHaveLength(2);
  });

  it("não aceita texto e link juntos, nem nenhum dos dois, e não deixa autorização solta", async () => {
    await expect(
      gravarSubmissao(db, { ...submissao, textoUrl: "https://github.com/x" }, "pgday-recife-2027"),
    ).rejects.toThrow();
    await expect(gravarSubmissao(db, { ...submissao, resumo: null }, "pgday-recife-2027")).rejects.toThrow();
    expect(await db.select().from(schema.consentimento)).toHaveLength(0);
  });
});
