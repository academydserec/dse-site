import nodemailer from "nodemailer";
import { z } from "zod";
import { CONTATO_PARCERIA } from "../conteudo";
import { type Pedido, TIPOS_DE_PARCEIRO } from "./validacao";

const esquemaEmail = z.object({
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535),
  SMTP_USER: z.string().min(1),
  SMTP_PASS: z.string().min(1),
  EMAIL_FROM: z.string().optional(),
});

/** Lê o SMTP do ambiente sem expor valores nas mensagens de erro. */
export function lerConfigDeEmail(origem: Record<string, string | undefined> = process.env) {
  const resultado = esquemaEmail.safeParse(origem);
  if (!resultado.success) {
    const campos = resultado.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Configuração de e-mail ausente ou inválida: ${campos}`);
  }
  return resultado.data;
}

// Quebras de linha em campos de uma linha abririam brecha para forjar cabeçalhos
const umaLinha = (texto: string) => texto.replace(/[\r\n]+/g, " ").trim();

/** Monta o e-mail para a equipe, em texto simples (sem HTML). */
export function montarEmail(pedido: Pedido) {
  const texto = [
    `Organização: ${umaLinha(pedido.organizacao)}`,
    `Tipo: ${TIPOS_DE_PARCEIRO[pedido.tipo]}`,
    `Contato: ${umaLinha(pedido.contato)}`,
    `E-mail: ${pedido.email}`,
    `Telefone: ${pedido.telefone ? umaLinha(pedido.telefone) : "não informado"}`,
    `Site ou rede social: ${pedido.site ?? "não informado"}`,
    "",
    "Mensagem:",
    pedido.mensagem,
    "",
    "A pessoa autorizou o contato da DSE por este e-mail.",
  ].join("\n");

  return {
    assunto: `Pedido de parceria: ${umaLinha(pedido.organizacao)}`,
    texto,
    responderPara: pedido.email,
  };
}

/** Envia o pedido de parceria para a equipe da DSE. */
export async function enviarPedido(pedido: Pedido) {
  const config = lerConfigDeEmail();
  const transporte = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
  });
  const email = montarEmail(pedido);
  await transporte.sendMail({
    from: config.EMAIL_FROM || config.SMTP_USER,
    to: CONTATO_PARCERIA.emailsDestino,
    replyTo: email.responderPara,
    subject: email.assunto,
    text: email.texto,
  });
}
