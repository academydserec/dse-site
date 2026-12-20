import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import { entrarComGoogle } from "../conta/usuarios";
import type { Vaga } from "../vagas/tratar";
import { assinar, cancelar, estaAssinando, listarAssinantes } from "./banco";
import { enviarResumos } from "./enviar";
import { gerarToken, lerToken, montarEmailDoResumo, selecionarVagas } from "./regras";

const AGORA = new Date("2026-12-21T12:00:00Z");
const vaga = (id: number, mudancas: Partial<Vaga> = {}): Vaga => ({
  id, titulo: `Analista de Dados ${id}`, empresa: "Empresa", local: "Remoto", nivel: "Pleno", stack: ["SQL", "Python"],
  url: `https://e.gupy.io/job/${id}`, publicadaEm: "2026-12-18T10:00:00Z", ...mudancas,
});
const perfil = { nivel: "Pleno", stacks: ["SQL", "Python"] };

describe("selecionarVagas", () => {
  it("ordena pelo match, corta no máximo e descarta o que combina pouco", () => {
    const vagas = [
      vaga(1, { stack: ["Spark", "Kafka", "AWS"], nivel: "Sênior" }), // nada em comum
      vaga(2),
      vaga(3, { stack: ["SQL", "Airflow"] }),
      ...[4, 5, 6, 7, 8].map((n) => vaga(n)),
    ];
    const r = selecionarVagas(perfil, vagas, AGORA);
    expect(r).toHaveLength(5);
    expect(r.every((v) => v.match >= 40)).toBe(true);
    expect(r.map((v) => v.id)).not.toContain(1);
    expect(r[0].match).toBe(100);
  });

  it("marca as novas, usa o desempate por novidade e devolve vazio sem perfil", () => {
    const r = selecionarVagas(perfil, [vaga(1, { publicadaEm: "2026-11-01T00:00:00Z" }), vaga(2)], AGORA);
    expect(r.map((v) => [v.id, v.nova])).toEqual([[2, true], [1, false]]);
    expect(selecionarVagas({ nivel: null, stacks: [] }, [vaga(1)], AGORA)).toEqual([]);
  });
});

describe("token de cancelamento", () => {
  it("vale para o e-mail e recusa adulteração", () => {
    const t = gerarToken("Maria@Exemplo.com", "segredo-de-teste-123456");
    expect(lerToken(t, "segredo-de-teste-123456")).toBe("maria@exemplo.com");
    expect(lerToken(t, "outro-segredo-123456789")).toBeNull();
    const [dados, assinatura] = t.split(".");
    const outro = Buffer.from("alvo@exemplo.com").toString("base64url");
    expect(lerToken(`${outro}.${assinatura}`, "segredo-de-teste-123456")).toBeNull();
    for (const ruim of ["", "x", `${dados}.`, `${dados}.${assinatura}.x`, "a.b"]) expect(lerToken(ruim, "segredo-de-teste-123456")).toBeNull();
  });
});

describe("montarEmailDoResumo", () => {
  it("traz as vagas, o link de cancelar e escapa o que vem de fora", () => {
    const [v] = selecionarVagas(perfil, [vaga(1, { titulo: '<img src=x onerror=alert(1)>', empresa: "A & B" })], AGORA);
    const m = montarEmailDoResumo({ nome: "Maria Silva\nBcc: x@y.com", vagas: [v], siteUrl: "https://site.exemplo", cancelar: "https://site.exemplo/api/resumo/cancelar?t=abc" });
    expect(m.assunto).toBe("1 vaga com match para você esta semana");
    expect(m.html).not.toContain("<img");
    expect(m.html).toContain("&lt;img");
    expect(m.html).toContain("A &amp; B");
    expect(m.texto).toContain("Olá, Maria!");
    expect(m.texto).toContain("https://e.gupy.io/job/1");
    expect(m.texto).toContain("/api/resumo/cancelar?t=abc");
  });
});

describe("assinatura e envio", () => {
  let db: NodePgDatabase<typeof schema>;
  beforeEach(async () => {
    db = await criarBancoDeTeste();
  });

  async function pessoa(n: number, perfilPronto = true) {
    const r = await entrarComGoogle(db, { sub: `g-${n}`, email: `p${n}@exemplo.com`, nome: `Pessoa ${n}` }, true);
    if (!r.ok) throw new Error("falhou");
    if (perfilPronto) await db.update(schema.usuario).set({ nivel: "Pleno", stacks: ["SQL", "Python"] });
    return `p${n}@exemplo.com`;
  }

  it("assinar e cancelar registram o aceite com a versão", async () => {
    const e = await pessoa(1);
    expect(await estaAssinando(db, e)).toBe(false);
    await assinar(db, e);
    expect(await estaAssinando(db, e)).toBe(true);
    const c = (await db.select().from(schema.consentimento)).find((x) => x.finalidade === "resumo_semanal");
    expect(c).toMatchObject({ finalidade: "resumo_semanal", origem: "academy", versaoDoTexto: "resumo-semanal-rascunho-1" });
    await cancelar(db, e);
    expect(await estaAssinando(db, e)).toBe(false);
  });

  it("só lista quem assinou e tem perfil", async () => {
    const a = await pessoa(1);
    await pessoa(2); // não assinou
    await assinar(db, a);
    expect((await listarAssinantes(db, 10)).map((x) => x.email)).toEqual([a]);
    await db.update(schema.usuario).set({ nivel: null, stacks: [] });
    expect(await listarAssinantes(db, 10)).toEqual([]);
  });

  it("envia uma vez por pessoa, pula quem não tem vaga e não repete na mesma semana", async () => {
    const a = await pessoa(1);
    await assinar(db, a);
    const enviar = vi.fn().mockResolvedValue(undefined);
    const opcoes = { vagas: [vaga(1), vaga(2)], agora: AGORA, siteUrl: "https://site.exemplo", segredo: "segredo-de-teste-123456", enviar };
    expect(await enviarResumos(db, opcoes)).toMatchObject({ assinantes: 1, enviados: 1, jaEnviados: 0 });
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0].para).toBe(a);
    expect(lerToken(new URL(enviar.mock.calls[0][0].cancelar).searchParams.get("t")!, opcoes.segredo)).toBe(a);
    expect(await enviarResumos(db, opcoes)).toMatchObject({ enviados: 0, jaEnviados: 1 });
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(await enviarResumos(db, { ...opcoes, vagas: [] })).toMatchObject({ enviados: 0, semVagas: 1 });
  });

  it("uma falha de envio não derruba os demais", async () => {
    const [a, b] = [await pessoa(1), await pessoa(2)];
    await assinar(db, a);
    await assinar(db, b);
    const enviar = vi.fn().mockRejectedValueOnce(new Error("smtp")).mockResolvedValue(undefined);
    const r = await enviarResumos(db, { vagas: [vaga(1)], agora: AGORA, siteUrl: "https://s.exemplo", segredo: "segredo-de-teste-123456", enviar });
    expect(r).toMatchObject({ assinantes: 2, enviados: 1, falhas: 1 });
  });
});
