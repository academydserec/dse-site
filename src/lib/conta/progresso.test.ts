import { describe, expect, it } from "vitest";
import type { Trilha } from "../trilhas/trilha";
import { ferramentasConhecidas } from "../vagas/tratar";
import {
  ferramentasParaOPerfil,
  lerProgresso,
  linkDeRepositorio,
  migrarProgresso,
  nivelDaTrilha,
  etapaQueEnsina,
  percentualDaTrilha,
  projetosDoPortfolio,
  projetosParaVaga,
  temVersaoNova,
} from "./progresso";

const etapa = (titulo: string, ferramentas: string[], topicos?: string[]): Trilha["etapas"][number] => ({
  titulo,
  semanas: 2,
  objetivos: ["o"],
  ferramentas,
  topicos,
  projeto: { nome: `Projeto ${titulo}`, descricao: "d", entregavel: "e" },
});
const trilha = (...etapas: Trilha["etapas"]): Trilha => ({ titulo: "T", resumo: "R", etapas });
const semProgresso = { concluidas: [], topicos: [], repositorios: {}, outrosRepositorios: [] };

describe("linkDeRepositorio", () => {
  it("aceita repositórios do GitHub e do GitLab, completando o https", () => {
    expect(linkDeRepositorio("github.com/maria/projeto")).toBe("https://github.com/maria/projeto");
    expect(linkDeRepositorio("http://gitlab.com/maria/projeto/tree/main")).toBe("https://gitlab.com/maria/projeto/tree/main");
  });

  it("recusa outros sites, perfis sem projeto, usuário e senha e scripts", () => {
    for (const ruim of [
      "https://evil.test/a/b",
      "https://github.com.evil.test/a/b",
      "https://github.com/maria",
      "https://a:b@github.com/a/b",
      "https://github.com:8443/a/b",
      "javascript:alert(1)",
      "",
      `https://github.com/a/${"x".repeat(300)}`,
    ]) {
      expect(linkDeRepositorio(ruim)).toBeNull();
    }
  });
});

describe("lerProgresso e percentual", () => {
  const conteudo = { ...trilha(etapa("A", [], ["t1", "t2"]), etapa("B", [], ["t1"])) };

  it("descarta o que não bate com as etapas e tópicos", () => {
    const p = lerProgresso({
      ...conteudo,
      concluidas: [1, 9],
      topicosFeitos: ["0-1", "0-7", "5-0", "x"],
      repositorios: { "1": "github.com/a/b", "9": "github.com/a/c", "0": "https://evil.test/x/y" },
    });
    expect(p).toEqual({ concluidas: [1], topicos: ["0-1"], repositorios: { "1": "https://github.com/a/b" }, outrosRepositorios: [] });
  });

  it("etapa concluída vale 1 e tópicos marcados contam uma fração", () => {
    expect(percentualDaTrilha(conteudo.etapas, { concluidas: [1], topicos: ["0-0"] })).toBe(75);
    expect(percentualDaTrilha(conteudo.etapas, semProgresso)).toBe(0);
    expect(percentualDaTrilha(conteudo.etapas, { concluidas: [0, 1], topicos: [] })).toBe(100);
  });
});

describe("migrarProgresso", () => {
  const antiga = trilha(etapa("Fundamentos de SQL", ["PostgreSQL"], ["JOINs", "Agregações"]), etapa("Orquestração", ["Airflow"]));
  const p = {
    concluidas: [0, 1],
    topicos: ["0-0"],
    repositorios: { "0": "https://github.com/a/sql", "1": "https://github.com/a/airflow" },
    outrosRepositorios: [],
  };

  it("leva o progresso para as etapas equivalentes, mesmo mudando a ordem", () => {
    const nova = trilha(etapa("Modelagem na nuvem", ["Terraform"]), etapa("Fundamentos de SQL", ["PostgreSQL"], ["Janelas", "JOINs"]), etapa("Orquestração", ["Airflow"]));
    const r = migrarProgresso(antiga, p, nova);
    expect(r.concluidas).toEqual([1, 2]);
    expect(r.topicos).toEqual(["1-1"]);
    expect(r.repositorios).toEqual({ "1": "https://github.com/a/sql", "2": "https://github.com/a/airflow" });
    expect(r.outrosRepositorios).toEqual([]);
  });

  it("não perde o repositório de uma etapa que saiu", () => {
    const r = migrarProgresso(antiga, p, trilha(etapa("Fundamentos de SQL", ["PostgreSQL"])));
    expect(r.concluidas).toEqual([0]);
    expect(r.outrosRepositorios).toEqual(["https://github.com/a/airflow"]);
  });

  it("percebe quando a versão publicada mudou", () => {
    expect(temVersaoNova(antiga, structuredClone(antiga))).toBe(false);
    expect(temVersaoNova(antiga, trilha(...antiga.etapas.slice(1)))).toBe(true);
  });
});

describe("ferramentas e nível", () => {
  it("traduz bibliotecas e bancos para o que as vagas pedem", () => {
    expect(ferramentasConhecidas(["PostgreSQL", "pandas", "Apache Airflow", "DBeaver"])).toEqual(["SQL", "Python", "Airflow"]);
    expect(ferramentasConhecidas(["Coisa desconhecida"])).toEqual([]);
  });

  it("sugere só o que ainda não está no perfil", () => {
    expect(ferramentasParaOPerfil(["PostgreSQL", "pandas"], ["SQL"])).toEqual(["Python"]);
  });

  it("usa o nível guardado ou o do título", () => {
    expect(nivelDaTrilha({ nivel: "senior" })).toBe("senior");
    expect(nivelDaTrilha({ titulo: "Trilha de IA – Nível Pleno" })).toBe("pleno");
    expect(nivelDaTrilha({ nivel: "mestre", titulo: "Trilha" })).toBe("junior");
  });
});

describe("portfólio e vagas", () => {
  const conteudo = {
    ...trilha(etapa("SQL na prática", ["PostgreSQL", "DBeaver"]), etapa("Pipelines", ["Apache Airflow", "pandas"]), etapa("Painéis", ["Metabase"])),
    concluidas: [0, 1],
    repositorios: { "0": "https://github.com/m/sql", "1": "https://github.com/m/pipe" },
  };

  it("monta os projetos com as ferramentas no nome que as vagas usam", () => {
    const p = projetosDoPortfolio([{ conteudo }]);
    expect(p.map((x) => [x.nome, x.ferramentas])).toEqual([
      ["Projeto SQL na prática", ["SQL"]],
      ["Projeto Pipelines", ["Python", "Airflow"]],
    ]);
  });

  it("mostra, para a vaga, só os projetos que usam o que ela pede, os mais ligados primeiro", () => {
    const p = projetosDoPortfolio([{ conteudo }]);
    expect(projetosParaVaga(p, ["SQL", "Python", "Airflow"]).map((x) => [x.nome, x.emComum])).toEqual([
      ["Projeto Pipelines", ["Python", "Airflow"]],
      ["Projeto SQL na prática", ["SQL"]],
    ]);
    expect(projetosParaVaga(p, ["Tableau"])).toEqual([]);
    expect(projetosDoPortfolio([{ conteudo: trilha(etapa("A", []), etapa("B", []), etapa("C", [])) }])).toEqual([]);
  });

  it("acha a etapa que ensina a ferramenta", () => {
    expect(etapaQueEnsina(conteudo, "Airflow")).toBe(1);
    expect(etapaQueEnsina(conteudo, "SQL")).toBe(0);
    expect(etapaQueEnsina(conteudo, "Spark")).toBe(-1);
  });
});
