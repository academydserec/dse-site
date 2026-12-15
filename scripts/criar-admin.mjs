// Cria um administrador do site, ou redefine a senha de quem já existe.
//   npm run admin:criar -- pessoa@exemplo.com "Nome da Pessoa"
//   npm run admin:criar:producao -- pessoa@exemplo.com "Nome da Pessoa"
// A senha é digitada aqui, sem aparecer na tela. Não há cadastro público no site.
import { createInterface } from "node:readline/promises";
import pg from "pg";
import { opcoesDeSsl } from "../src/db/ssl.ts";
import { gerarHash, problemaDaSenha } from "../src/lib/admin/senha.ts";

const argumentos = process.argv.slice(2);
const automatico = argumentos.includes("--senha-do-ambiente"); // só para automação e testes
const [emailInformado, nome] = argumentos.filter((a) => !a.startsWith("--"));

function sair(mensagem) {
  console.error(mensagem);
  process.exit(1);
}

const email = emailInformado?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  sair('Uso: npm run admin:criar -- pessoa@exemplo.com "Nome da Pessoa"');
}
const url = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
if (!url) sair("Faltam DATABASE_ADMIN_URL ou DATABASE_URL no arquivo de ambiente.");

/** Lê uma linha sem mostrar o que é digitado. */
function lerSenha(pergunta) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) return reject(new Error("Rode em um terminal interativo."));
    process.stdout.write(pergunta);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    let texto = "";
    const terminar = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.off("data", aoReceber);
      process.stdout.write("\n");
    };
    const aoReceber = (trecho) => {
      for (const c of trecho) {
        if (c === "\r" || c === "\n") {
          terminar();
          return resolve(texto);
        }
        if (c === "\u0003") {
          terminar();
          process.exit(130);
        }
        if (c === "\u007f" || c === "\b") texto = texto.slice(0, -1);
        else if (c >= " ") texto += c;
      }
    };
    process.stdin.on("data", aoReceber);
  });
}

const destino = new URL(url);
console.log(`Banco: ${destino.hostname}:${destino.port || 5432}${destino.pathname}`);

if (!automatico) {
  const conversa = createInterface({ input: process.stdin, output: process.stdout });
  const resposta = await conversa.question(`Criar ou atualizar o administrador ${email} neste banco? (sim/não) `);
  conversa.close();
  if (resposta.trim().toLowerCase() !== "sim") sair("Cancelado. Nada foi alterado.");
}

let senha;
if (automatico) {
  senha = process.env.ADMIN_SENHA ?? "";
} else {
  senha = await lerSenha("Senha (12 a 128 caracteres): ");
  if (senha !== (await lerSenha("Repita a senha: "))) sair("As senhas não são iguais. Nada foi alterado.");
}
const problema = problemaDaSenha(senha);
if (problema) sair(`${problema} Nada foi alterado.`);

const cliente = new pg.Client({ connectionString: url, ssl: opcoesDeSsl() });
try {
  await cliente.connect();
  const hash = await gerarHash(senha);
  const { rows } = await cliente.query(
    `insert into admin_usuario (email, nome, senha_hash) values ($1, $2, $3)
     on conflict (email) do update
       set senha_hash = excluded.senha_hash, ativo = true, nome = coalesce(excluded.nome, admin_usuario.nome)
     returning id, (xmax = 0) as criado`,
    [email, nome ?? null, hash],
  );
  // Quem teve a senha redefinida precisa entrar de novo em todos os lugares
  await cliente.query("delete from admin_sessao where usuario_id = $1", [rows[0].id]);
  console.log(rows[0].criado ? `Administrador ${email} criado.` : `Senha de ${email} redefinida.`);
} catch (erro) {
  sair(`Falha ao gravar: ${erro.code ?? erro.message}`);
} finally {
  await cliente.end().catch(() => {});
}
