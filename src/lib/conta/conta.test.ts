import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import type { Trilha } from "../trilhas/trilha";
import type { Vaga } from "../vagas/tratar";
import { abrirSessao, encerrarSessao, resumoDoToken, usuarioDaSessao } from "./sessao";
import { alternarVagaSalva, excluirTrilha, atualizarTrilha, etapasConcluidas, idsDasVagasSalvas, listarTrilhas, marcarEtapa, marcarTopico, salvarRepositorio, listarVagasSalvas, MAXIMO_DE_TRILHAS, MAXIMO_DE_VAGAS, removerVagaSalva, salvarTrilha } from "./salvos";
import { AVISO_DO_PERFIL, entrarComGoogle, excluirPerfil } from "./usuarios";

let db: NodePgDatabase<typeof schema>;
beforeEach(async () => {
  db = await criarBancoDeTeste();
});

const maria = { sub: "g-1", email: "maria@exemplo.com", nome: "Maria" };
const vaga = (id: number): Vaga => ({
  id,
  titulo: `Analista de Dados ${id}`,
  empresa: "Empresa",
  local: "Remoto",
  nivel: "Pleno",
  stack: ["SQL", "Python"],
  url: `https://exemplo.gupy.io/job/${id}`,
  publicadaEm: null,
});
const trilha: Trilha = {
  titulo: "Trilha",
  resumo: "Resumo",
  etapas: [1, 2, 3].map((n) => ({
    titulo: `Etapa ${n}`,
    semanas: 2,
    objetivos: ["Objetivo"],
    ferramentas: ["PostgreSQL"],
    projeto: { nome: "Projeto", descricao: "Descrição", entregavel: "Entregável" },
  })),
};

describe("entrarComGoogle", () => {
  it("cria o perfil só com o aceite e registra o consentimento com a versão do texto", async () => {
    const r = await entrarComGoogle(db, maria, true);
    expect(r).toMatchObject({ ok: true, novo: true });
    const [aceite] = await db.select().from(schema.consentimento);
    expect(aceite).toMatchObject({ email: maria.email, finalidade: "perfil_academy", origem: "academy", versaoDoTexto: AVISO_DO_PERFIL.versao });
    const [u] = await db.select().from(schema.usuario);
    expect(u.consentimentoId).toBe(aceite.id);
  });

  it("sem o aceite, não grava nada", async () => {
    expect(await entrarComGoogle(db, maria, false)).toEqual({ ok: false, motivo: "consentimento" });
    expect(await db.select().from(schema.usuario)).toHaveLength(0);
    expect(await db.select().from(schema.consentimento)).toHaveLength(0);
  });

  it("quem já tem perfil entra sem o aceite e o e-mail e o nome são atualizados", async () => {
    const primeiro = await entrarComGoogle(db, maria, true);
    const segundo = await entrarComGoogle(db, { ...maria, email: "maria.nova@exemplo.com", nome: "Maria S." }, false);
    expect(segundo).toMatchObject({ ok: true, novo: false });
    expect(segundo.ok && primeiro.ok && segundo.usuarioId).toBe(primeiro.ok && primeiro.usuarioId);
    const [u] = await db.select().from(schema.usuario);
    expect(u).toMatchObject({ email: "maria.nova@exemplo.com", nome: "Maria S." });
    expect(await db.select().from(schema.usuario)).toHaveLength(1);
  });

  it("duas entradas ao mesmo tempo criam um só perfil", async () => {
    await Promise.all([entrarComGoogle(db, maria, true), entrarComGoogle(db, maria, true)]);
    expect(await db.select().from(schema.usuario)).toHaveLength(1);
  });
});

describe("sessão", () => {
  it("abre, encontra a pessoa e encerra; só o resumo do token fica no banco", async () => {
    const r = await entrarComGoogle(db, maria, true);
    if (!r.ok) throw new Error("falhou");
    const token = await abrirSessao(db, r.usuarioId);
    expect((await usuarioDaSessao(db, token))?.email).toBe(maria.email);
    const [linha] = await db.select().from(schema.sessaoUsuario);
    expect(linha.tokenHash).toBe(resumoDoToken(token));
    expect(linha.tokenHash).not.toBe(token);
    await encerrarSessao(db, token);
    expect(await usuarioDaSessao(db, token)).toBeNull();
  });

  it("recusa token desconhecido, vazio ou sessão vencida", async () => {
    const r = await entrarComGoogle(db, maria, true);
    if (!r.ok) throw new Error("falhou");
    const token = await abrirSessao(db, r.usuarioId);
    expect(await usuarioDaSessao(db, "outro")).toBeNull();
    expect(await usuarioDaSessao(db, "")).toBeNull();
    await db.update(schema.sessaoUsuario).set({ expiraEm: new Date(Date.now() - 1000) });
    expect(await usuarioDaSessao(db, token)).toBeNull();
  });
});

describe("vagas e trilhas salvas", () => {
  async function pessoa(sub = "g-1", email = "maria@exemplo.com") {
    const r = await entrarComGoogle(db, { sub, email, nome: "N" }, true);
    if (!r.ok) throw new Error("falhou");
    return r.usuarioId;
  }

  it("salva e tira a vaga, guardando uma cópia", async () => {
    const id = await pessoa();
    expect(await alternarVagaSalva(db, id, vaga(10))).toEqual({ salva: true });
    expect(await idsDasVagasSalvas(db, id)).toEqual([10]);
    const [copia] = await listarVagasSalvas(db, id);
    expect(copia).toMatchObject({ titulo: "Analista de Dados 10", stack: ["SQL", "Python"], url: "https://exemplo.gupy.io/job/10" });
    expect(await alternarVagaSalva(db, id, vaga(10))).toEqual({ salva: false });
    expect(await idsDasVagasSalvas(db, id)).toEqual([]);
  });

  it("limita o número de vagas e de trilhas por pessoa", async () => {
    const id = await pessoa();
    for (let i = 1; i <= MAXIMO_DE_VAGAS; i++) await alternarVagaSalva(db, id, vaga(i));
    expect(await alternarVagaSalva(db, id, vaga(999))).toEqual({ erro: "limite" });
    for (let i = 0; i < MAXIMO_DE_TRILHAS; i++) await salvarTrilha(db, id, { vagaId: null, area: "ia", trilha });
    expect(await salvarTrilha(db, id, { vagaId: null, area: "ia", trilha })).toEqual({ erro: "limite" });
  });

  it("cada pessoa só mexe nas próprias vagas e trilhas", async () => {
    const a = await pessoa("g-1", "a@exemplo.com");
    const b = await pessoa("g-2", "b@exemplo.com");
    await alternarVagaSalva(db, a, vaga(1));
    await removerVagaSalva(db, b, 1);
    expect(await idsDasVagasSalvas(db, a)).toEqual([1]);
    const salva = await salvarTrilha(db, a, { vagaId: 1, area: "ia", trilha });
    if (!("id" in salva)) throw new Error("falhou");
    await excluirTrilha(db, b, salva.id);
    expect(await listarTrilhas(db, a)).toHaveLength(1);
    await excluirTrilha(db, a, salva.id);
    expect(await listarTrilhas(db, a)).toHaveLength(0);
  });

  it("excluir o perfil apaga tudo da pessoa e encerra o aceite, sem mexer nos outros", async () => {
    const a = await pessoa("g-1", "a@exemplo.com");
    const b = await pessoa("g-2", "b@exemplo.com");
    for (const p of [a, b]) {
      await alternarVagaSalva(db, p, vaga(1));
      await salvarTrilha(db, p, { vagaId: 1, area: "ia", trilha });
      await abrirSessao(db, p);
    }
    await excluirPerfil(db, a);
    expect(await db.select().from(schema.usuario).where(eq(schema.usuario.id, a))).toHaveLength(0);
    expect(await db.select().from(schema.vagaSalva)).toHaveLength(1);
    expect(await db.select().from(schema.trilhaSalva)).toHaveLength(1);
    expect(await db.select().from(schema.sessaoUsuario)).toHaveLength(1);
    const aceites = await db.select().from(schema.consentimento);
    expect(aceites.find((c) => c.email === "a@exemplo.com")?.revogadoEm).not.toBeNull();
    expect(aceites.find((c) => c.email === "b@exemplo.com")?.revogadoEm).toBeNull();
  });
});

describe("perfil profissional", () => {
  it("guarda o nível e as ferramentas e devolve na sessão (base do match)", async () => {
    const { salvarPerfilProfissional } = await import("./usuarios");
    const r = await entrarComGoogle(db, { sub: "g-9", email: "p@exemplo.com", nome: "P" }, true);
    if (!r.ok) throw new Error("falhou");
    expect((await usuarioDaSessao(db, await abrirSessao(db, r.usuarioId)))).toMatchObject({ nivel: null, stacks: [] });
    await salvarPerfilProfissional(db, r.usuarioId, { nivel: "Pleno", stacks: ["SQL", "Python"] });
    const token = await abrirSessao(db, r.usuarioId);
    expect(await usuarioDaSessao(db, token)).toMatchObject({ nivel: "Pleno", stacks: ["SQL", "Python"] });
  });
});

describe("progresso na trilha", () => {
  async function seguindo(sub = "g-1", email = "maria@exemplo.com") {
    const r = await entrarComGoogle(db, { sub, email, nome: "N" }, true);
    if (!r.ok) throw new Error("falhou");
    const salva = await salvarTrilha(db, r.usuarioId, { vagaId: null, area: "ia", trilha });
    if (!("id" in salva)) throw new Error("falhou");
    return { pessoa: r.usuarioId, id: salva.id };
  }

  it("marca e desmarca etapas, sem repetir", async () => {
    const { pessoa, id } = await seguindo();
    expect(await marcarEtapa(db, pessoa, id, 2, true)).toEqual([2]);
    expect(await marcarEtapa(db, pessoa, id, 0, true)).toEqual([0, 2]);
    expect(await marcarEtapa(db, pessoa, id, 0, true)).toEqual([0, 2]);
    expect(await marcarEtapa(db, pessoa, id, 2, false)).toEqual([0]);
    const [linha] = await listarTrilhas(db, pessoa);
    expect(etapasConcluidas(linha.conteudo)).toEqual([0]);
    expect((linha.conteudo as Trilha).etapas).toHaveLength(3);
  });

  it("marcações ao mesmo tempo não se apagam", async () => {
    const { pessoa, id } = await seguindo();
    await Promise.all([0, 1, 2].map((i) => marcarEtapa(db, pessoa, id, i, true)));
    const [linha] = await listarTrilhas(db, pessoa);
    expect(etapasConcluidas(linha.conteudo)).toEqual([0, 1, 2]);
  });

  it("recusa etapa que não existe e trilha de outra pessoa", async () => {
    const a = await seguindo("g-1", "a@exemplo.com");
    const b = await seguindo("g-2", "b@exemplo.com");
    expect(await marcarEtapa(db, a.pessoa, a.id, 3, true)).toBeNull();
    expect(await marcarEtapa(db, a.pessoa, a.id, -1, true)).toBeNull();
    expect(await marcarEtapa(db, b.pessoa, a.id, 0, true)).toBeNull();
  });

  it("ignora índices inválidos guardados", () => {
    expect(etapasConcluidas({ etapas: [1, 2], concluidas: [1, 9, -1, "0", 1] })).toEqual([1]);
    expect(etapasConcluidas(null)).toEqual([]);
  });
});

describe("remover do portfólio", () => {
  async function comProjetos() {
    const r = await entrarComGoogle(db, { sub: "g-r", email: "r@exemplo.com", nome: "R" }, true);
    if (!r.ok) throw new Error("falhou");
    const salva = await salvarTrilha(db, r.usuarioId, { vagaId: null, area: "ia", trilha });
    if (!("id" in salva)) throw new Error("falhou");
    await salvarRepositorio(db, r.usuarioId, salva.id, 0, "github.com/r/um");
    await salvarRepositorio(db, r.usuarioId, salva.id, 1, "github.com/r/dois");
    return { pessoa: r.usuarioId, id: salva.id };
  }

  it("tira só o projeto escolhido e preserva o progresso", async () => {
    const { pessoa, id } = await comProjetos();
    await marcarEtapa(db, pessoa, id, 0, true);
    expect(await salvarRepositorio(db, pessoa, id, 0, "")).toEqual({ "1": "https://github.com/r/dois" });
    const [linha] = await listarTrilhas(db, pessoa);
    expect(etapasConcluidas(linha.conteudo)).toEqual([0]);
  });

  it("tira um projeto guardado de uma versão anterior da trilha", async () => {
    const { pessoa, id } = await comProjetos();
    const publicada: Trilha = { ...trilha, etapas: [trilha.etapas[0], trilha.etapas[2]] };
    await atualizarTrilha(db, pessoa, id, { ...publicada, etapas: [...publicada.etapas, trilha.etapas[1]].slice(0, 3) });
    const { removerOutroRepositorio } = await import("./salvos");
    const antes = (await listarTrilhas(db, pessoa))[0].conteudo as { outrosRepositorios?: string[] };
    expect(await removerOutroRepositorio(db, pessoa, id, "https://github.com/r/inexistente")).toEqual(antes.outrosRepositorios ?? []);
    for (const link of antes.outrosRepositorios ?? []) expect(await removerOutroRepositorio(db, pessoa, id, link)).not.toContain(link);
  });

  it("outra pessoa não consegue remover o projeto", async () => {
    const { id } = await comProjetos();
    const o = await entrarComGoogle(db, { sub: "g-o", email: "o@exemplo.com", nome: "O" }, true);
    if (!o.ok) throw new Error("falhou");
    expect(await salvarRepositorio(db, o.usuarioId, id, 0, "")).toBeNull();
    const { removerOutroRepositorio } = await import("./salvos");
    expect(await removerOutroRepositorio(db, o.usuarioId, id, "https://github.com/r/um")).toBeNull();
  });
});

describe("tópicos, repositório e atualização da trilha", () => {
  const comTopicos: Trilha = { ...trilha, etapas: trilha.etapas.map((e) => ({ ...e, topicos: ["JOINs", "Agregações"] })) };

  async function seguindo() {
    const r = await entrarComGoogle(db, { sub: "g-t", email: "t@exemplo.com", nome: "T" }, true);
    if (!r.ok) throw new Error("falhou");
    const salva = await salvarTrilha(db, r.usuarioId, { vagaId: null, area: "ia", trilha: comTopicos, nivel: "pleno" });
    if (!("id" in salva)) throw new Error("falhou");
    return { pessoa: r.usuarioId, id: salva.id };
  }

  it("marca tópicos e guarda o repositório, recusando link de fora", async () => {
    const { pessoa, id } = await seguindo();
    expect(await marcarTopico(db, pessoa, id, 0, 1, true)).toEqual(["0-1"]);
    expect(await marcarTopico(db, pessoa, id, 0, 5, true)).toBeNull();
    expect(await salvarRepositorio(db, pessoa, id, 0, "github.com/t/projeto")).toEqual({ "0": "https://github.com/t/projeto" });
    expect(await salvarRepositorio(db, pessoa, id, 0, "https://evil.test/a/b")).toBe("link");
    expect(await salvarRepositorio(db, pessoa, id, 0, "  ")).toEqual({});
  });

  it("atualiza para a versão publicada levando o progresso e o nível", async () => {
    const { pessoa, id } = await seguindo();
    await marcarEtapa(db, pessoa, id, 1, true);
    await salvarRepositorio(db, pessoa, id, 1, "github.com/t/dois");
    const publicada: Trilha = { ...comTopicos, titulo: "Trilha nova", etapas: [comTopicos.etapas[1], comTopicos.etapas[0], comTopicos.etapas[2]] };
    const p = await atualizarTrilha(db, pessoa, id, publicada);
    expect(p?.concluidas).toEqual([0]);
    expect(p?.repositorios).toEqual({ "0": "https://github.com/t/dois" });
    const [linha] = await listarTrilhas(db, pessoa);
    expect(linha.titulo).toBe("Trilha nova");
    expect((linha.conteudo as { nivel?: string }).nivel).toBe("pleno");
  });
});
