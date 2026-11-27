// Cria o .env a partir do .env.example, com senhas aleatórias.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log("O arquivo .env já existe. Nada foi alterado.");
} else {
  const senha = () => randomBytes(24).toString("hex");
  const conteudo = readFileSync(".env.example", "utf8")
    .replaceAll("troque-esta-senha-admin", senha())
    .replaceAll("troque-esta-senha-app", senha());
  writeFileSync(".env", conteudo, { flag: "wx" });
  console.log("Arquivo .env criado com senhas aleatórias.");
}
