import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import { entrarComGoogle, excluirPerfil } from "../conta/usuarios";
import {
  aceitarRegras,
  bloquearAutor,
  criarTopico,
  denunciar,
  denunciasAbertas,
  lerTopico,
  listarTopicos,
  ocultar,
  responder,
  situacaoNoForum,
  trancar,
} from "./banco";
import { ehId, ehModerador, esquemaDeResposta, esquemaDeTopico, validar } from "./regras";

let db: NodePgDatabase<typeof schema>;
beforeEach(async () => {
  db = await criarBancoDeTeste();
});

async function pessoa(n: number) {
  const r = await entrarComGoogle(db, { sub: `g-${n}`, email: `p${n}@exemplo.com`, nome: `Pessoa ${n}` }, true);
  if (!r.ok) throw new Error("falhou");
  return r.usuarioId;
}
const novo = { categoria: "duvidas", titulo: "Como começar em SQL?", corpo: "Quero começar e não sei por onde." } as const;

describe("regras", () => {
  it("valida tópico e resposta e limita links", () => {
    expect(validar(esquemaDeTopico, novo).ok).toBe(true);
    expect(validar(esquemaDeTopico, { ...novo, titulo: "oi" }).ok).toBe(false);
    expect(validar(esquemaDeTopico, { ...novo, categoria: "x" }).ok).toBe(false);
    expect(validar(esquemaDeResposta, { corpo: "  " }).ok).toBe(false);
    expect(validar(esquemaDeResposta, { corpo: "a".repeat(3001) }).ok).toBe(false);
    expect(validar(esquemaDeResposta, { corpo: "http://a.com http://b.com http://c.com http://d.com" }).ok).toBe(false);
  });

  it("reconhece moderadores só pela lista", () => {
    expect(ehModerador("Mod@exemplo.com", "outra@x.com, mod@exemplo.com")).toBe(true);
    expect(ehModerador("mod@exemplo.com", "")).toBe(false);
    expect(ehModerador(undefined, "a@b.com")).toBe(false);
    expect(ehModerador("", ",")).toBe(false);
    expect(ehId("123")).toBe(false);
  });
});

describe("conversa", () => {
  it("só escreve quem aceitou as regras e não está bloqueada", async () => {
    const a = await pessoa(1);
    expect(await situacaoNoForum(db, a)).toEqual({ bloqueada: false, aceitou: false });
    await aceitarRegras(db, a);
    expect(await situacaoNoForum(db, a)).toEqual({ bloqueada: false, aceitou: true });
    await bloquearAutor(db, a, true);
    expect((await situacaoNoForum(db, a)).bloqueada).toBe(true);
    await bloquearAutor(db, a, false);
    expect((await situacaoNoForum(db, a)).bloqueada).toBe(false);
  });

  it("cria tópico, responde, conta as respostas e respeita o trancamento", async () => {
    const a = await pessoa(1);
    const id = await criarTopico(db, a, novo);
    expect(await responder(db, a, id, "Comece pelo SELECT")).toBe("ok");
    const { itens, total } = await listarTopicos(db, {});
    expect(total).toBe(1);
    expect(itens[0]).toMatchObject({ respostas: 1, autor: "Pessoa 1" });
    expect((await listarTopicos(db, { categoria: "projetos" })).total).toBe(0);
    expect((await lerTopico(db, id))?.respostas).toHaveLength(1);
    await trancar(db, id, true);
    expect(await responder(db, a, id, "mais uma")).toBe("fechado");
  });
});

describe("moderação", () => {
  it("três pessoas diferentes denunciando ocultam a mensagem; repetir não conta", async () => {
    const [a, b, c, d] = [await pessoa(1), await pessoa(2), await pessoa(3), await pessoa(4)];
    const id = await criarTopico(db, a, novo);
    const alvo = { topicoId: id, respostaId: null, motivo: "spam" };
    await denunciar(db, b, alvo);
    await denunciar(db, b, alvo);
    await denunciar(db, c, alvo);
    expect(await lerTopico(db, id)).not.toBeNull();
    await denunciar(db, d, alvo);
    expect(await lerTopico(db, id)).toBeNull();
    expect((await lerTopico(db, id, true))?.topico.oculto).toBe(true);
    expect(await denunciasAbertas(db)).toHaveLength(3);
    await ocultar(db, id, null, false);
    expect(await lerTopico(db, id)).not.toBeNull();
    expect(await denunciasAbertas(db)).toHaveLength(0);
  });

  it("oculta uma resposta sem mexer no tópico", async () => {
    const a = await pessoa(1);
    const id = await criarTopico(db, a, novo);
    await responder(db, a, id, "resposta");
    const resposta = (await lerTopico(db, id))!.respostas[0];
    await ocultar(db, id, resposta.id, true);
    expect((await lerTopico(db, id))?.respostas).toHaveLength(0);
    expect((await lerTopico(db, id, true))?.respostas).toHaveLength(1);
  });

  it("excluir o perfil apaga o texto da pessoa, mantém a conversa dos outros e o bloqueio", async () => {
    const [a, b] = [await pessoa(1), await pessoa(2)];
    await aceitarRegras(db, a);
    const id = await criarTopico(db, a, novo);
    await responder(db, b, id, "resposta de outra pessoa");
    await bloquearAutor(db, a, true);
    await excluirPerfil(db, a);
    const lido = (await lerTopico(db, id))!;
    expect(lido.topico).toMatchObject({ titulo: "[tópico removido]", autor: null, autorId: null });
    expect(lido.topico.corpo).not.toContain("começar");
    expect(lido.respostas[0].corpo).toBe("resposta de outra pessoa");
    expect(await db.select().from(schema.forumBloqueio)).toHaveLength(1);
    const volta = await pessoa(1);
    expect((await situacaoNoForum(db, volta)).bloqueada).toBe(true);
  });
});
