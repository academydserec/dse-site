// Cria o .env a partir do .env.example, com senhas aleatórias.
// Se o .env já existir, só acrescenta o que foi criado depois dele.
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const segredo = () => randomBytes(24).toString("hex");

if (existsSync(".env")) {
  if (/^ALTCHA_HMAC_SECRET=/m.test(readFileSync(".env", "utf8"))) {
    console.log("O arquivo .env já existe. Nada foi alterado.");
  } else {
    appendFileSync(".env", `\nALTCHA_HMAC_SECRET=${segredo()}\n`);
    console.log("ALTCHA_HMAC_SECRET acrescentado ao .env.");
  }
} else {
  const conteudo = readFileSync(".env.example", "utf8")
    .replaceAll("troque-esta-senha-admin", segredo())
    .replaceAll("troque-esta-senha-app", segredo())
    .replaceAll("troque-este-segredo-altcha", segredo());
  writeFileSync(".env", conteudo, { flag: "wx" });
  console.log("Arquivo .env criado com senhas aleatórias.");
}
