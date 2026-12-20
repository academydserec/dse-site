import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import { ehAdministrador } from "./acesso";
import { atualizarStatus, buscar, contarPorStatus, ehFonte, exportarCsv, listar } from "./registros";

let db: NodePgDatabase<typeof schema>;
beforeEach(async () => {
  db = await criarBancoDeTeste();
});

async function semear() {
  const [c] = await db.insert(schema.consentimento).values({ email: "a@x.com", finalidade: "avaliar_proposta", origem: "spotlight", versaoDoTexto: "v" }).returning();
  const proposta = (nome: string, titulo: string) => ({
    nome, email: `${nome.toLowerCase()}@x.com`, maiorDeIdade: true, nivel: "pleno" as const, tipo: "palestrar" as const, area: "ia" as const,
    formato: "palestra" as const, titulo, resumo: "Resumo", consentimentoId: c.id,
  });
  await db.insert(schema.propostaPalestra).values([proposta("Ana", "IA na prática"), proposta("Bia", "=HYPERLINK(\"http://evil.test\")")]);
  await db.insert(schema.submissaoCall4papers).values({
    chamada: "pgday", nome: "Caio", email: "caio@x.com", titulo: "Postgres", texto: "Texto longo", maiorDeIdade: true,
    consentimentoDadosId: c.id, consentimentoTextoId: c.id,
  });
}

describe("ehAdministrador", () => {
  it("só reconhece e-mails da lista, sem diferenciar maiúsculas", () => {
    expect(ehAdministrador("Mod@Exemplo.com", "x@y.com, mod@exemplo.com")).toBe(true);
    expect(ehAdministrador("mod@exemplo.com", "")).toBe(false);
    expect(ehAdministrador(undefined, "a@b.com")).toBe(false);
    expect(ehAdministrador("", " , ")).toBe(false);
    expect(ehAdministrador("outra@exemplo.com", "mod@exemplo.com")).toBe(false);
  });
});

describe("registros", () => {
  it("reconhece só as fontes conhecidas", () => {
    expect(ehFonte("propostas") && ehFonte("submissoes")).toBe(true);
    expect([ehFonte("usuario"), ehFonte("__proto__"), ehFonte(undefined)]).toEqual([false, false, false]);
  });

  it("conta por status, lista, busca e pagina", async () => {
    await semear();
    expect((await contarPorStatus(db, "propostas")).total).toBe(2);
    expect((await contarPorStatus(db, "submissoes")).porStatus.enviada).toBe(1);
    expect((await listar(db, "propostas", {})).itens).toHaveLength(2);
    expect((await listar(db, "propostas", { busca: "ana" })).itens.map((i) => i.nome)).toEqual(["Ana"]);
    expect((await listar(db, "propostas", { busca: "%" })).itens).toHaveLength(0); // % não vira curinga
    expect((await listar(db, "propostas", { status: "aprovada" })).total).toBe(0);
    expect((await listar(db, "propostas", { pagina: 99 })).pagina).toBe(1);
  });

  it("mostra o detalhe e muda o status", async () => {
    await semear();
    const [{ id }] = (await listar(db, "propostas", { busca: "Ana" })).itens;
    const d = await buscar(db, "propostas", id);
    expect(d).toMatchObject({ titulo: "IA na prática", texto: "Resumo", status: "enviada" });
    expect(await atualizarStatus(db, "propostas", id, "aprovada")).toBe(true);
    expect((await buscar(db, "propostas", id))?.status).toBe("aprovada");
    expect(await atualizarStatus(db, "propostas", "00000000-0000-0000-0000-000000000000", "aprovada")).toBe(false);
    expect(await buscar(db, "propostas", "nao-e-id")).toBeNull();
    const [s] = (await listar(db, "submissoes", {})).itens;
    expect((await buscar(db, "submissoes", s.id))?.campos[0]).toEqual(["Chamada", "pgday"]);
  });

  it("exporta CSV neutralizando fórmulas", async () => {
    await semear();
    const csv = await exportarCsv(db, "propostas");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil.test"")"');
    expect(csv).not.toContain(',"=HYPERLINK');
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(3);
  });
});
