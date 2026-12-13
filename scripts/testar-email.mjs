// Envia um e-mail de teste para o próprio SMTP_USER, para conferir a configuração.
// Uso: npm run email:testar
import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
  console.error("Faltam variáveis: confira SMTP_HOST, SMTP_PORT, SMTP_USER e SMTP_PASS no .env.");
  process.exit(1);
}

const transporte = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT),
  secure: Number(SMTP_PORT) === 465,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

try {
  await transporte.sendMail({
    from: EMAIL_FROM || SMTP_USER,
    to: SMTP_USER,
    subject: "Teste do site da DSE",
    text: "Se você recebeu esta mensagem, o envio de e-mails do site está configurado.",
  });
  console.log(`E-mail de teste enviado para ${SMTP_USER}. Confira a caixa de entrada.`);
} catch (erro) {
  console.error("Falha no envio:", erro.code ?? erro.name, "-", erro.responseCode ?? "");
  process.exit(1);
}
