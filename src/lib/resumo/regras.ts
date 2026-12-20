import { createHmac, timingSafeEqual } from "node:crypto";
import { calcularMatch, type PerfilProfissional } from "../conta/match";
import type { Vaga } from "../vagas/tratar";

/** Texto provisório, aguardando revisão jurídica. A versão fica gravada junto com o aceite. */
export const AVISO_DO_RESUMO = {
  versao: "resumo-semanal-rascunho-1",
  texto:
    "Quero receber, uma vez por semana, um e-mail da DSE com as vagas que mais combinam com o meu perfil. Posso cancelar a qualquer momento, pelo perfil ou pelo link do e-mail.",
} as const;

export const MAXIMO_DE_VAGAS_NO_EMAIL = 5;
export const MATCH_MINIMO = 40;
const DIAS_DE_NOVIDADE = 8;

export type VagaDoResumo = Vaga & { match: number; nova: boolean };

/** As vagas que mais combinam com o perfil, com o match mínimo, as novas da semana primeiro em caso de empate. */
export function selecionarVagas(perfil: PerfilProfissional, vagas: Vaga[], agora: Date, maximo = MAXIMO_DE_VAGAS_NO_EMAIL): VagaDoResumo[] {
  const limite = agora.getTime() - DIAS_DE_NOVIDADE * 24 * 60 * 60 * 1000;
  return vagas
    .map((v) => ({ ...v, match: calcularMatch(perfil, v).percentual, nova: v.publicadaEm ? Date.parse(v.publicadaEm) >= limite : false }))
    .filter((v): v is VagaDoResumo => v.match !== null && v.match >= MATCH_MINIMO)
    .sort((a, b) => b.match - a.match || Number(b.nova) - Number(a.nova) || (b.publicadaEm ?? "").localeCompare(a.publicadaEm ?? ""))
    .slice(0, maximo);
}

// ---- link de cancelamento: assinado, para ninguém cancelar o e-mail de outra pessoa ----

const chave = (segredo: string) => createHmac("sha256", segredo).update("resumo-semanal").digest();
const assinar = (dados: string, segredo: string) => createHmac("sha256", chave(segredo)).update(dados).digest("base64url");

export function gerarToken(email: string, segredo: string) {
  const dados = Buffer.from(email.trim().toLowerCase()).toString("base64url");
  return `${dados}.${assinar(dados, segredo)}`;
}

/** O e-mail do token, ou null se a assinatura não bate. (Sem validade: o link de cancelar deve valer sempre.) */
export function lerToken(token: string, segredo: string): string | null {
  const [dados, assinatura, resto] = token.split(".");
  if (!dados || !assinatura || resto !== undefined) return null;
  const esperado = Buffer.from(assinar(dados, segredo));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  const email = Buffer.from(dados, "base64url").toString("utf8");
  return /^[^\s@]+@[^\s@]+$/.test(email) ? email : null;
}

// ---- o e-mail ----

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const umaLinha = (t: string) => t.replace(/[\r\n]+/g, " ").trim();

export type Mensagem = { para: string; assunto: string; texto: string; html: string; cancelar: string };

export function montarEmailDoResumo({ nome, vagas, siteUrl, cancelar }: { nome: string; vagas: VagaDoResumo[]; siteUrl: string; cancelar: string }): Omit<Mensagem, "para"> {
  const primeiro = umaLinha(nome).split(" ")[0] || "Olá";
  const assunto = vagas.length === 1 ? "1 vaga com match para você esta semana" : `${vagas.length} vagas com match para você esta semana`;
  const linhaDe = (v: VagaDoResumo) => `${v.titulo} — ${v.empresa} · ${v.local} · ${v.match}% de match${v.nova ? " · nova" : ""}`;

  const texto = [
    `Olá, ${primeiro}!`,
    "",
    "Estas são as vagas da semana que mais combinam com o seu perfil na DSE Academy:",
    "",
    ...vagas.flatMap((v) => [`• ${linhaDe(v)}`, `  ${v.url}`, ""]),
    `Ajuste o seu nível e as suas ferramentas para melhorar o match: ${siteUrl}/conta`,
    "",
    "A candidatura acontece no site da vaga (Gupy); a DSE não participa do processo seletivo.",
    `Para não receber mais este resumo: ${cancelar}`,
  ].join("\n");

  const itens = vagas
    .map(
      (v) => `<li style="margin:0 0 14px"><a href="${escapar(v.url)}" style="font-weight:600;color:#162f96">${escapar(v.titulo)}</a><br><span style="color:#454f75">${escapar(v.empresa)} · ${escapar(v.local)}</span><br><span style="font-size:13px">${v.match}% de match${v.nova ? " · <strong>nova</strong>" : ""}</span></li>`,
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0e1a58"><h1 style="font-size:20px">Olá, ${escapar(primeiro)}!</h1><p>Estas são as vagas da semana que mais combinam com o seu perfil na DSE Academy:</p><ul style="padding-left:18px">${itens}</ul><p><a href="${escapar(siteUrl)}/conta" style="color:#162f96">Ajuste o seu nível e as suas ferramentas</a> para melhorar o match.</p><p style="font-size:12px;color:#454f75">A candidatura acontece no site da vaga (Gupy); a DSE não participa do processo seletivo.<br><a href="${escapar(cancelar)}" style="color:#454f75">Não quero mais receber este resumo</a></p></div>`;

  return { assunto, texto, html, cancelar };
}
