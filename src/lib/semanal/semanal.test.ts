import { describe, expect, it, vi } from "vitest";
import dados from "../../data/semanal.json";
import { areaDaVaga } from "../trilhas/vaga";
import { buscarVagasNaGupy, BUSCAS } from "../vagas/buscar";
import { esquemaSemanal } from "./esquema";

describe("src/data/semanal.json", () => {
  it("tem o formato que o site espera (se a rotina gravar algo inválido, a CI avisa)", () => {
    const lido = esquemaSemanal.safeParse(dados);
    expect(lido.error?.issues).toBeUndefined();
    expect(lido.success).toBe(true);
  });
});

describe("esquemaSemanal", () => {
  const base = { geradoEm: null, fonte: "x", vagas: [], demanda: {}, trilhas: {}, projetos: {} };
  const vaga = { id: 1, titulo: "Analista de Dados", empresa: "E", local: "Remoto", nivel: "Pleno", stack: ["SQL"], url: "https://e.gupy.io/job/1", publicadaEm: null };

  it("aceita o vazio e uma vaga válida", () => {
    expect(esquemaSemanal.safeParse(base).success).toBe(true);
    expect(esquemaSemanal.safeParse({ ...base, vagas: [vaga] }).success).toBe(true);
  });

  it("recusa vaga com link fora da Gupy ou sem https, e área desconhecida", () => {
    expect(esquemaSemanal.safeParse({ ...base, vagas: [{ ...vaga, url: "https://evil.test/job/1" }] }).success).toBe(false);
    expect(esquemaSemanal.safeParse({ ...base, vagas: [{ ...vaga, url: "http://e.gupy.io/job/1" }] }).success).toBe(false);
    expect(esquemaSemanal.safeParse({ ...base, demanda: { culinaria: {} } }).success).toBe(false);
    expect(esquemaSemanal.safeParse({ ...base, trilhas: { ia: { mestre: {} } } }).success).toBe(false);
  });
});

describe("buscarVagasNaGupy", () => {
  const resposta = (data: unknown[], status = 200) => new Response(JSON.stringify({ data }), { status });

  it("junta as respostas e conta quantas buscas deram certo", async () => {
    const buscar = vi.fn().mockImplementation(async () => resposta([{ id: 1 }, { id: 2 }]));
    const r = await buscarVagasNaGupy(buscar, 0);
    expect(buscar).toHaveBeenCalledTimes(BUSCAS.length);
    expect(r.respondidas).toBe(BUSCAS.length);
    expect(r.brutas).toHaveLength(BUSCAS.length * 2);
  });

  it("segue em frente quando uma busca falha, mas falha se nenhuma responde", async () => {
    const parcial = vi.fn().mockResolvedValueOnce(resposta([], 500)).mockImplementation(async () => resposta([{ id: 1 }]));
    expect((await buscarVagasNaGupy(parcial, 0)).respondidas).toBe(BUSCAS.length - 1);
    await expect(buscarVagasNaGupy(vi.fn().mockImplementation(async () => resposta([], 503)), 0)).rejects.toThrow("Nenhuma busca");
    await expect(buscarVagasNaGupy(vi.fn().mockRejectedValue(new Error("rede")), 0)).rejects.toThrow("Nenhuma busca");
  });

  it("ignora resposta sem lista de vagas", async () => {
    const r = await buscarVagasNaGupy(vi.fn().mockImplementation(async () => new Response("{}")), 0);
    expect(r.brutas).toEqual([]);
  });
});

describe("areaDaVaga", () => {
  it("escolhe a área pelo título", () => {
    expect(areaDaVaga("Engenheira de Dados Sênior")).toBe("engenharia_de_dados");
    expect(areaDaVaga("Cientista de Dados Pleno")).toBe("ciencia_de_dados");
    expect(areaDaVaga("Engenheiro de Machine Learning")).toBe("ia");
    expect(areaDaVaga("Analista de BI")).toBe("analise_de_dados");
    expect(areaDaVaga("Pessoa Analista de Dados")).toBe("analise_de_dados");
  });
});
