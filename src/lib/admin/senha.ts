// Sem importações do projeto e só com sintaxe que o Node entende direto: o script
// `npm run admin:criar` carrega este arquivo sem passar pelo build.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// scrypt com custo acima do mínimo recomendado pela OWASP (N=2^15, r=8, p=3)
const N = 32768;
const R = 8;
const P = 3;
const TAMANHO = 64;
const MEMORIA_MAXIMA = 128 * 1024 * 1024;

export const TAMANHO_MINIMO_DA_SENHA = 12;
export const TAMANHO_MAXIMO_DA_SENHA = 128;

function derivar(senha: string, sal: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(senha.normalize("NFKC"), sal, TAMANHO, { N: n, r, p, maxmem: MEMORIA_MAXIMA }, (erro, chave) =>
      erro ? reject(erro) : resolve(chave),
    );
  });
}

/** Mensagem de erro se a senha não serve, ou null. */
export function problemaDaSenha(senha: string): string | null {
  if (senha.length < TAMANHO_MINIMO_DA_SENHA) {
    return `Use pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.`;
  }
  if (senha.length > TAMANHO_MAXIMO_DA_SENHA) {
    return `Use no máximo ${TAMANHO_MAXIMO_DA_SENHA} caracteres.`;
  }
  if (new Set(senha).size < 4) return "Use uma senha menos repetitiva.";
  return null;
}

/** Hash para guardar no banco: scrypt$N$r$p$sal$hash (base64url). */
export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await derivar(senha, sal, N, R, P);
  return ["scrypt", N, R, P, sal.toString("base64url"), chave.toString("base64url")].join("$");
}

/** Confere a senha em tempo constante. Hash malformado = false. */
export async function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split("$");
  if (partes.length !== 6 || partes[0] !== "scrypt") return false;
  const [, n, r, p, sal, hash] = partes;
  try {
    const esperado = Buffer.from(hash, "base64url");
    const obtido = await derivar(senha, Buffer.from(sal, "base64url"), Number(n), Number(r), Number(p));
    return esperado.length === obtido.length && timingSafeEqual(esperado, obtido);
  } catch {
    return false;
  }
}

// Usado quando o e-mail não existe, para o tempo de resposta não revelar quais e-mails são válidos
let hashFalso: Promise<string> | undefined;
export function conferirSenhaFalsa(senha: string) {
  hashFalso ??= gerarHash("senha-que-nunca-sera-usada");
  return hashFalso.then((h) => conferirSenha(senha, h));
}
