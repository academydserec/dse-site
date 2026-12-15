import { describe, expect, it } from "vitest";
import { ehDeDados, limparTexto, linkDaGupy, nivelDaVaga, stackDaVaga, tratarVagas } from "./tratar";

const AGORA = new Date("2026-12-15T12:00:00Z");

const vaga = (mudancas: Record<string, unknown> = {}) => ({
  id: 1,
  name: "Analista de Dados Pleno",
  description: "Você vai usar SQL, Python e Power BI no dia a dia.",
  careerPageName: "Empresa Exemplo",
  workplaceType: "remote",
  city: "",
  state: "",
  jobUrl: "https://exemplo.gupy.io/job/abc?jobBoardSource=gupy_portal",
  publishedDate: "2026-12-14T10:00:00.000Z",
  applicationDeadline: "2027-02-01T00:00:00.000Z",
  ...mudancas,
});

describe("linkDaGupy", () => {
  it("aceita só https da Gupy, sem usuário e senha", () => {
    expect(linkDaGupy("https://exemplo.gupy.io/job/abc")).toBe("https://exemplo.gupy.io/job/abc");
    for (const ruim of [
      "http://exemplo.gupy.io/job/abc",
      "https://gupy.io.evil.test/job/abc",
      "https://evil.test/?u=gupy.io",
      "https://a:b@exemplo.gupy.io/x",
      "javascript:alert(1)",
      "",
    ]) {
      expect(linkDaGupy(ruim)).toBeNull();
    }
  });
});

describe("ehDeDados", () => {
  it("aceita títulos da área e recusa o que só tem a palavra dados", () => {
    for (const t of ["Analista de Dados", "Pessoa Engenheira de Dados Sr", "Data Scientist", "Analista de BI", "Engenheiro de Machine Learning"]) {
      expect(ehDeDados(t)).toBe(true);
    }
    for (const t of ["Analista de Proteção de Dados", "Digitador de entrada de dados", "Técnico de Data Center", "Vendedor", "Encarregado DPO"]) {
      expect(ehDeDados(t)).toBe(false);
    }
  });
});

describe("nivelDaVaga", () => {
  it("lê o nível do título", () => {
    expect(nivelDaVaga("Analista de Dados Júnior")).toBe("Júnior");
    expect(nivelDaVaga("Analista de Dados Jr")).toBe("Júnior");
    expect(nivelDaVaga("Analista de Dados I")).toBe("Júnior");
    expect(nivelDaVaga("Engenheiro de Dados Pleno")).toBe("Pleno");
    expect(nivelDaVaga("Engenheira de Dados II")).toBe("Pleno");
    expect(nivelDaVaga("Cientista de Dados Sênior")).toBe("Sênior");
    expect(nivelDaVaga("Engenheiro de Dados III")).toBe("Sênior");
    expect(nivelDaVaga("Estágio em Dados")).toBe("Estágio");
    expect(nivelDaVaga("Analista de Dados")).toBe("Não informado");
  });
});

describe("stackDaVaga", () => {
  it("acha ferramentas conhecidas, no máximo quatro", () => {
    expect(stackDaVaga("SQL, Python e Power BI")).toEqual(["SQL", "Python", "Power BI"]);
    expect(stackDaVaga("sql python airflow spark aws docker")).toHaveLength(4);
    expect(stackDaVaga("Trabalhamos com a letra R e relatórios")).not.toContain("SQL");
    expect(stackDaVaga("nada a ver")).toEqual([]);
  });
});

describe("limparTexto", () => {
  it("tira caracteres de controle, espaços repetidos e limita o tamanho", () => {
    expect(limparTexto("  a\u0000\n\nb\u202e  c ", 50)).toBe("a b c");
    expect(limparTexto("abcdef", 3)).toBe("abc");
  });
});

describe("tratarVagas", () => {
  it("monta a vaga com nível, local e stack", () => {
    const [v] = tratarVagas([vaga()], AGORA);
    expect(v).toMatchObject({
      id: 1,
      titulo: "Analista de Dados Pleno",
      empresa: "Empresa Exemplo",
      local: "Remoto",
      nivel: "Pleno",
      stack: ["SQL", "Python", "Power BI"],
      url: "https://exemplo.gupy.io/job/abc?jobBoardSource=gupy_portal",
    });
    expect(v).not.toHaveProperty("description");
  });

  it("descarta o que não passa nas validações", () => {
    const entradas = [
      vaga({ id: 2, jobUrl: "https://evil.test/job" }),
      vaga({ id: 3, name: "Analista de Proteção de Dados" }),
      vaga({ id: 4, applicationDeadline: "2026-12-01T00:00:00.000Z" }),
      vaga({ id: 5, name: 123 }),
      vaga({ id: -1 }),
      null,
      "texto",
      vaga({ id: 6 }),
    ];
    expect(tratarVagas(entradas, AGORA).map((v) => v.id)).toEqual([6]);
  });

  it("remove repetidas e ordena da mais nova para a mais antiga", () => {
    const lista = tratarVagas(
      [
        vaga({ id: 10, publishedDate: "2026-12-01T00:00:00Z" }),
        vaga({ id: 11, publishedDate: "2026-12-10T00:00:00Z" }),
        vaga({ id: 10, publishedDate: "2026-12-01T00:00:00Z" }),
      ],
      AGORA,
    );
    expect(lista.map((v) => v.id)).toEqual([11, 10]);
  });

  it("monta o local híbrido e presencial com cidade", () => {
    const [h] = tratarVagas([vaga({ id: 20, workplaceType: "hybrid", city: "Recife", state: "Pernambuco" })], AGORA);
    expect(h.local).toBe("Híbrido, Recife/Pernambuco");
    const [p] = tratarVagas([vaga({ id: 21, workplaceType: "on-site" })], AGORA);
    expect(p.local).toBe("Presencial");
  });
});
