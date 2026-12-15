import { describe, expect, it } from "vitest";
import { calcularMatch, classeDoMatch, lerPerfilProfissional } from "./match";

const vaga = { nivel: "Pleno", stack: ["SQL", "Python", "Airflow", "AWS"] };

describe("calcularMatch", () => {
  it("100% quando tem todas as ferramentas e o nível é o mesmo", () => {
    const m = calcularMatch({ nivel: "Pleno", stacks: ["SQL", "Python", "Airflow", "AWS", "Docker"] }, vaga);
    expect(m).toMatchObject({ percentual: 100, faltam: [], nivel: "igual" });
  });

  it("pesa 70% as ferramentas e 30% o nível, e diz o que falta", () => {
    const m = calcularMatch({ nivel: "Pleno", stacks: ["SQL", "Python"] }, vaga);
    expect(m.tem).toEqual(["SQL", "Python"]);
    expect(m.faltam).toEqual(["Airflow", "AWS"]);
    expect(m.percentual).toBe(65); // 0,5 * 0,7 + 1 * 0,3
  });

  it("sobrar nível pesa menos do que faltar nível", () => {
    const stacks = ["SQL", "Python", "Airflow", "AWS"];
    const acima = calcularMatch({ nivel: "Sênior", stacks }, vaga).percentual!;
    const abaixo = calcularMatch({ nivel: "Júnior", stacks }, vaga).percentual!;
    const estagio = calcularMatch({ nivel: "Estágio", stacks }, vaga).percentual!;
    expect(acima).toBeGreaterThan(abaixo);
    expect(abaixo).toBeGreaterThan(estagio);
    expect(acima).toBe(94); // 0,7 + 0,3 * 0,8
  });

  it("sem ferramentas na vaga, vale só o nível; sem nível no perfil, só as ferramentas", () => {
    expect(calcularMatch({ nivel: "Pleno", stacks: ["SQL"] }, { nivel: "Pleno", stack: [] }).percentual).toBe(100);
    expect(calcularMatch({ nivel: null, stacks: ["SQL", "Python"] }, vaga).percentual).toBe(50);
  });

  it("vaga sem nível informado dá nota intermediária ao nível", () => {
    const m = calcularMatch({ nivel: "Pleno", stacks: ["SQL", "Python", "Airflow", "AWS"] }, { ...vaga, nivel: "Não informado" });
    expect(m.percentual).toBe(91); // 0,7 + 0,3 * 0,7
    expect(m.nivel).toBe("desconhecido");
  });

  it("perfil só com nível e vaga com ferramentas: ferramentas contam zero", () => {
    expect(calcularMatch({ nivel: "Pleno", stacks: [] }, vaga).percentual).toBe(30);
  });

  it("perfil vazio não tem match", () => {
    expect(calcularMatch({ nivel: null, stacks: [] }, vaga).percentual).toBeNull();
  });
});

describe("classeDoMatch", () => {
  it("separa em alto, médio e baixo", () => {
    expect([90, 75, 74, 50, 49, 0].map(classeDoMatch)).toEqual([
      "Match alto", "Match alto", "Match médio", "Match médio", "Match baixo", "Match baixo",
    ]);
  });
});

describe("lerPerfilProfissional", () => {
  it("aceita nível e ferramentas conhecidos, sem repetição", () => {
    expect(lerPerfilProfissional("Pleno", ["SQL", "SQL", "Python"])).toEqual({ nivel: "Pleno", stacks: ["SQL", "Python"] });
    expect(lerPerfilProfissional("", [])).toEqual({ nivel: null, stacks: [] });
  });

  it("recusa nível ou ferramenta desconhecidos", () => {
    expect(lerPerfilProfissional("Mestre", [])).toBeNull();
    expect(lerPerfilProfissional("Pleno", ["SQL", "<script>"])).toBeNull();
    expect(lerPerfilProfissional("Não informado", [])).toBeNull();
  });
});
