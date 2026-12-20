import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import nodemailer from "nodemailer";
import type * as schema from "../../db/schema";
import { permitirAcesso } from "../limite";
import { lerConfigDeEmail } from "../parceria/email";
import type { Vaga } from "../vagas/tratar";
import { listarAssinantes } from "./banco";
import { gerarToken, type Mensagem, montarEmailDoResumo, selecionarVagas } from "./regras";

export const LIMITE_POR_EXECUCAO = 200;
const CINCO_DIAS = 5 * 24 * 60 * 60 * 1000;

/**
 * Envia o resumo a quem assinou. Cada pessoa recebe no máximo um por cinco dias (se a rotina rodar duas vezes,
 * ninguém recebe repetido) e só quando há vaga com match suficiente.
 */
export async function enviarResumos(
  db: NodePgDatabase<typeof schema>,
  o: { vagas: Vaga[]; agora: Date; siteUrl: string; segredo: string; enviar: (m: Mensagem) => Promise<void>; limite?: number },
) {
  const resultado = { assinantes: 0, enviados: 0, semVagas: 0, jaEnviados: 0, falhas: 0 };
  const assinantes = await listarAssinantes(db, o.limite ?? LIMITE_POR_EXECUCAO);
  resultado.assinantes = assinantes.length;

  for (const a of assinantes) {
    const vagas = selecionarVagas({ nivel: a.nivel, stacks: a.stacks }, o.vagas, o.agora);
    if (vagas.length === 0) {
      resultado.semVagas++;
      continue;
    }
    if (!(await permitirAcesso(db, { escopo: "resumo-semanal", chave: a.email, maximo: 1, janelaMs: CINCO_DIAS }))) {
      resultado.jaEnviados++;
      continue;
    }
    const cancelar = `${o.siteUrl}/api/resumo/cancelar?t=${gerarToken(a.email, o.segredo)}`;
    try {
      await o.enviar({ para: a.email, ...montarEmailDoResumo({ nome: a.nome, vagas, siteUrl: o.siteUrl, cancelar }) });
      resultado.enviados++;
    } catch {
      // Sem registrar o e-mail da pessoa no log
      resultado.falhas++;
    }
  }
  return resultado;
}

/** Envia pelo SMTP configurado, com o cabeçalho de cancelamento com um clique. */
export function enviadorSmtp() {
  const config = lerConfigDeEmail();
  const transporte = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
  });
  return (m: Mensagem) =>
    transporte
      .sendMail({
        from: config.EMAIL_FROM || config.SMTP_USER,
        to: m.para,
        subject: m.assunto,
        text: m.texto,
        html: m.html,
        headers: { "List-Unsubscribe": `<${m.cancelar}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      })
      .then(() => undefined);
}
