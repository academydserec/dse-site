// Usa o PGlite (PostgreSQL embutido) com as migrações reais, sem precisar de Docker.
import { PGlite } from "@electric-sql/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { gravarProposta } from "./gravar";
import { AVISO_DE_PRIVACIDADE, AVISO_NOVIDADES } from "./opcoes";
import type { Proposta } from "./validacao";

const banco = drizzle(new PGlite(), { schema });
const db = banco as unknown as NodePgDatabase<typeof schema>;

const proposta: Proposta = {
  nome: "Pessoa de Teste",
  email: "pessoa@exemplo.test",
  linkedinUrl: null,
  cidadeUf: null,
  tipo: "palestrar",
  nivel: "pleno",
  area: "ia",
  formato: "palestra",
  disponibilidade: null,
  titulo: "Um título",
  resumo: "Um resumo",
  maiorDeIdade: true,
  consentimento: true,
  novidades: false,
};

beforeAll(() => migrate(banco, { migrationsFolder: "drizzle" }), 30_000);
beforeEach(async () => {
  await db.delete(schema.propostaPalestra);
  await db.delete(schema.consentimento);
});

describe("gravarProposta", () => {
  it("grava a proposta ligada a um consentimento", async () => {
    await gravarProposta(db, proposta);

    const [aceite] = await db.select().from(schema.consentimento);
    const [gravada] = await db.select().from(schema.propostaPalestra);
    expect(aceite.versaoDoTexto).toBe(AVISO_DE_PRIVACIDADE.versao);
    expect(gravada).toMatchObject({ consentimentoId: aceite.id, status: "enviada" });
  });

  it("não registra novidades por e-mail quando a caixa não foi marcada", async () => {
    await gravarProposta(db, proposta);
    const aceites = await db.select().from(schema.consentimento);
    expect(aceites.map((a) => a.finalidade)).toEqual(["avaliar_proposta"]);
  });

  it("registra o aceite de novidades, com a versão do texto, quando marcado", async () => {
    await gravarProposta(db, { ...proposta, novidades: true });
    const aceites = await db.select().from(schema.consentimento);
    const novidades = aceites.find((a) => a.finalidade === "novidades_por_email");
    expect(aceites).toHaveLength(2);
    expect(novidades).toMatchObject({ origem: "spotlight", versaoDoTexto: AVISO_NOVIDADES.versao });
  });

  it("reaproveita o consentimento na segunda proposta do mesmo e-mail", async () => {
    await gravarProposta(db, proposta);
    await gravarProposta(db, { ...proposta, titulo: "Outro título" });

    expect(await db.select().from(schema.consentimento)).toHaveLength(1);
    expect(await db.select().from(schema.propostaPalestra)).toHaveLength(2);
  });

  it("renova o consentimento quando o texto do aviso muda", async () => {
    await db.insert(schema.consentimento).values({
      email: proposta.email,
      finalidade: "avaliar_proposta",
      origem: "spotlight",
      versaoDoTexto: "versao-antiga",
    });
    await gravarProposta(db, proposta);

    const aceites = await db.select().from(schema.consentimento);
    const ativos = aceites.filter((a) => a.revogadoEm === null);
    expect(aceites).toHaveLength(2);
    expect(ativos.map((a) => a.versaoDoTexto)).toEqual([AVISO_DE_PRIVACIDADE.versao]);
  });

  it("não deixa consentimento solto se a proposta falhar", async () => {
    await expect(gravarProposta(db, { ...proposta, titulo: "" })).rejects.toThrow();
    expect(await db.select().from(schema.consentimento)).toHaveLength(0);
  });
});
