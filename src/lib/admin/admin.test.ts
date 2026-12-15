import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { criarBancoDeTeste } from "../../test/banco";
import { gravarSubmissao } from "../call4papers/gravar";
import type { Submissao } from "../call4papers/validacao";
import { entrar } from "./login";
import { gerarHash } from "./senha";
import { criarSessao, encerrarSessao, encerrarSessoesDoUsuario, hashDoToken, usuarioDaSessao } from "./sessao";
import {
  atualizarStatus,
  buscarSubmissao,
  contarPorStatus,
  gerarCsv,
  listarSubmissoes,
  todasParaExportar,
} from "./submissoes";

type Banco = Awaited<ReturnType<typeof criarBancoDeTeste>>;
let db: Banco;
let ana: { id: string };

const SENHA = "uma senha de teste bem longa";
const CHAMADA = "pgday-recife-2027";

async function novoUsuario(email: string, ativo = true) {
  const [u] = await db
    .insert(schema.adminUsuario)
    .values({ email, nome: "Pessoa", senhaHash: await gerarHash(SENHA), ativo })
    .returning({ id: schema.adminUsuario.id });
  return u;
}

const submissao = (n: number, mudancas: Partial<Submissao> = {}): Submissao => ({
  nome: `Pessoa ${n}`,
  email: `pessoa${n}@exemplo.test`,
  telefone: null,
  linkedinUrl: null,
  githubUrl: null,
  titulo: `Trabalho ${n}`,
  resumo: `Resumo ${n}`,
  textoUrl: null,
  maiorDeIdade: true,
  autorizaDados: true,
  autorizaTexto: true,
  ...mudancas,
});

beforeAll(async () => {
  db = await criarBancoDeTeste();
  ana = await novoUsuario("ana@dse.test");
}, 60_000);

describe("login e sessão", () => {
  it("abre a sessão com e-mail e senha certos e guarda só o hash do token", async () => {
    const r = await entrar(db, { email: " ANA@dse.test ", senha: SENHA, ip: "1.1.1.1" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(await usuarioDaSessao(db, r.token)).toMatchObject({ id: ana.id, email: "ana@dse.test" });

    const guardados = await db.select({ h: schema.adminSessao.tokenHash }).from(schema.adminSessao);
    expect(guardados.map((g) => g.h)).toContain(hashDoToken(r.token));
    expect(guardados.map((g) => g.h)).not.toContain(r.token);
  });

  it("dá a mesma resposta para senha errada, e-mail desconhecido e pessoa desativada", async () => {
    await novoUsuario("inativa@dse.test", false);
    for (const [email, senha] of [
      ["ana@dse.test", "senha errada de teste"],
      ["ninguem@dse.test", SENHA],
      ["inativa@dse.test", SENHA],
    ]) {
      expect(await entrar(db, { email, senha, ip: "2.2.2.2" })).toEqual({ ok: false, motivo: "credenciais" });
    }
  });

  it("limita as tentativas por e-mail", async () => {
    const tentativas = [];
    for (let i = 0; i < 6; i++) {
      tentativas.push(await entrar(db, { email: "alvo@dse.test", senha: "errada de teste", ip: `3.3.3.${i}` }));
    }
    expect(tentativas.slice(0, 5).every((t) => !t.ok && t.motivo === "credenciais")).toBe(true);
    expect(tentativas[5]).toEqual({ ok: false, motivo: "limite" });
  });

  it("limita as tentativas por endereço", async () => {
    // Já houve 20 tentativas deste endereço na janela: a próxima é barrada antes de conferir senha
    await db
      .insert(schema.limiteAcesso)
      .values(Array.from({ length: 20 }, () => ({ escopo: "admin-login-ip", chave: "4.4.4.4" })));
    expect(await entrar(db, { email: "qualquer@dse.test", senha: SENHA, ip: "4.4.4.4" })).toEqual({
      ok: false,
      motivo: "limite",
    });
    // outro endereço não é afetado
    expect((await entrar(db, { email: "ana@dse.test", senha: SENHA, ip: "4.4.4.5" })).ok).toBe(true);
  });

  it("encerra a sessão ao sair e recusa token desconhecido ou vazio", async () => {
    const { token } = await criarSessao(db, ana.id);
    expect(await usuarioDaSessao(db, token)).not.toBeNull();
    await encerrarSessao(db, token);
    expect(await usuarioDaSessao(db, token)).toBeNull();
    expect(await usuarioDaSessao(db, "token-que-nao-existe")).toBeNull();
    expect(await usuarioDaSessao(db, "")).toBeNull();
  });

  it("recusa sessão expirada e sessão de pessoa desativada", async () => {
    const expirada = await criarSessao(db, ana.id);
    await db
      .update(schema.adminSessao)
      .set({ expiraEm: sql`now() - interval '1 minute'` })
      .where(eq(schema.adminSessao.tokenHash, hashDoToken(expirada.token)));
    expect(await usuarioDaSessao(db, expirada.token)).toBeNull();

    const bia = await novoUsuario("bia@dse.test");
    const sessaoDaBia = await criarSessao(db, bia.id);
    expect(await usuarioDaSessao(db, sessaoDaBia.token)).not.toBeNull();
    await db.update(schema.adminUsuario).set({ ativo: false }).where(eq(schema.adminUsuario.id, bia.id));
    expect(await usuarioDaSessao(db, sessaoDaBia.token)).toBeNull();
  });

  it("derruba todas as sessões de uma pessoa", async () => {
    const cris = await novoUsuario("cris@dse.test");
    const [a, b] = [await criarSessao(db, cris.id), await criarSessao(db, cris.id)];
    await encerrarSessoesDoUsuario(db, cris.id);
    expect(await usuarioDaSessao(db, a.token)).toBeNull();
    expect(await usuarioDaSessao(db, b.token)).toBeNull();
  });
});

describe("submissões", () => {
  beforeAll(async () => {
    for (let n = 1; n <= 27; n++) {
      await gravarSubmissao(db, submissao(n, n === 5 ? { resumo: null, textoUrl: "https://github.com/x/y" } : {}), CHAMADA);
    }
    await gravarSubmissao(db, submissao(99, { nome: "Maria 100% _legal_", titulo: "Banco de dados" }), CHAMADA);
  }, 60_000);

  it("conta por status", async () => {
    const { porStatus, total } = await contarPorStatus(db);
    expect(total).toBe(28);
    expect(porStatus.enviada).toBe(28);
    expect(porStatus.aprovada).toBe(0);
  });

  it("pagina, da mais nova para a mais antiga", async () => {
    const primeira = await listarSubmissoes(db, { pagina: 1 });
    expect(primeira).toMatchObject({ total: 28, pagina: 1, paginas: 2 });
    expect(primeira.itens).toHaveLength(25);
    expect(primeira.itens[0].nome).toBe("Maria 100% _legal_");
    const segunda = await listarSubmissoes(db, { pagina: 2 });
    expect(segunda.itens).toHaveLength(3);
    // página fora do intervalo cai na última
    expect((await listarSubmissoes(db, { pagina: 99 })).pagina).toBe(2);
    expect((await listarSubmissoes(db, { pagina: -3 })).pagina).toBe(1);
  });

  it("busca por nome, e-mail e título, tratando % e _ como texto comum", async () => {
    expect((await listarSubmissoes(db, { busca: "pessoa7@" })).total).toBe(1);
    expect((await listarSubmissoes(db, { busca: "banco de dados" })).total).toBe(1);
    expect((await listarSubmissoes(db, { busca: "100%" })).total).toBe(1);
    expect((await listarSubmissoes(db, { busca: "%" })).total).toBe(1);
    expect((await listarSubmissoes(db, { busca: "_" })).total).toBe(1);
  });

  it("muda o status e registra quem mudou", async () => {
    const [alvo] = (await listarSubmissoes(db, { busca: "pessoa7@" })).itens;
    expect(await atualizarStatus(db, alvo.id, "aprovada", ana.id)).toBe(true);
    expect(await atualizarStatus(db, "00000000-0000-0000-0000-000000000000", "aprovada", ana.id)).toBe(false);

    const detalhe = await buscarSubmissao(db, alvo.id);
    expect(detalhe).toMatchObject({ status: "aprovada", atualizadoPor: "ana@dse.test", titulo: "Trabalho 7" });
    expect(detalhe?.statusAtualizadoEm).toBeInstanceOf(Date);
    expect(detalhe?.autorizacoes.map((a) => a.finalidade).sort()).toEqual(["acesso_ao_texto", "avaliar_proposta"]);

    expect((await listarSubmissoes(db, { status: "aprovada" })).total).toBe(1);
    expect((await contarPorStatus(db)).porStatus.aprovada).toBe(1);
  });

  it("devolve null para submissão inexistente", async () => {
    expect(await buscarSubmissao(db, "00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  it("gera CSV seguro: aspas, BOM, quebras e fórmulas neutralizadas", async () => {
    await gravarSubmissao(
      db,
      submissao(200, {
        nome: '=HYPERLINK("http://mau.test")',
        titulo: '+cmd|"x"',
        resumo: 'linha 1\nlinha "2"',
      }),
      CHAMADA,
    );
    const csv = gerarCsv(await todasParaExportar(db));
    expect(csv.startsWith("\uFEFF\"Data\",")).toBe(true);
    expect(csv).toContain("\"'=HYPERLINK(\"\"http://mau.test\"\")\"");
    expect(csv).toContain("\"'+cmd|\"\"x\"\"\"");
    expect(csv).toContain('"linha 1\nlinha ""2"""');
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(30);
  });
});

describe("RLS", () => {
  it("todas as tabelas do schema public têm RLS ligado", async () => {
    const r = await db.execute(sql`
      select c.relname as tabela
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
      order by 1`);
    expect(r.rows).toEqual([]);
  });

  it("existem as tabelas que o teste espera proteger", async () => {
    const r = await db.execute(sql`
      select count(*)::int as n from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity`);
    expect((r.rows[0] as { n: number }).n).toBeGreaterThanOrEqual(10);
  });
});
