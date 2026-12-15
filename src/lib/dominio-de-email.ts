import { resolve4, resolve6, resolveMx } from "node:dns/promises";
import { DOMINIOS_COMUNS } from "./email";

type Resolvedores = {
  mx: (dominio: string) => Promise<{ exchange: string }[]>;
  endereco: (dominio: string) => Promise<unknown[]>;
};

const padrao: Resolvedores = {
  mx: resolveMx,
  endereco: async (d) => {
    try {
      return await resolve4(d);
    } catch (falha) {
      if (!semResposta(falha)) throw falha;
      return resolve6(d);
    }
  },
};

const PRAZO_MS = 3000;
const VALIDADE_MS = 10 * 60 * 1000;
const guardados = new Map<string, { recebe: boolean; ate: number }>();

/** O DNS respondeu que o nome não existe ou não tem esse tipo de registro. */
function semResposta(falha: unknown) {
  const codigo = (falha as { code?: string } | null)?.code;
  return codigo === "ENOTFOUND" || codigo === "ENODATA";
}

async function comPrazo<T>(promessa: Promise<T>): Promise<T> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const prazo = new Promise<never>((_, rejeitar) => {
    relogio = setTimeout(() => rejeitar(Object.assign(new Error("prazo"), { code: "ETIMEOUT" })), PRAZO_MS);
  });
  try {
    return await Promise.race([promessa, prazo]);
  } finally {
    clearTimeout(relogio);
  }
}

/**
 * O domínio consegue receber e-mail? Procura registros MX e, se não houver, um endereço
 * (regra de SMTP). Só diz "não" quando o DNS afirma que não existe; se a consulta falhar
 * (lentidão, DNS fora do ar), deixa passar, para não barrar quem digitou certo.
 */
export async function dominioRecebeEmail(
  dominio: string,
  dns: Resolvedores = padrao,
  agora = Date.now(),
): Promise<boolean> {
  const nome = dominio.toLowerCase().replace(/\.$/, "");
  if (DOMINIOS_COMUNS.includes(nome)) return true;
  const guardado = guardados.get(nome);
  if (guardado && guardado.ate > agora) return guardado.recebe;

  let recebe: boolean;
  let definitivo = true;
  try {
    const registros = await comPrazo(dns.mx(nome));
    // MX nulo ("."): o domínio declara que não recebe e-mail
    recebe = registros.some((r) => r.exchange && r.exchange !== ".");
    if (!recebe && registros.length > 0) {
      guardados.set(nome, { recebe, ate: agora + VALIDADE_MS });
      return false;
    }
    if (!recebe) throw Object.assign(new Error("sem MX"), { code: "ENODATA" });
  } catch (falha) {
    if (!semResposta(falha)) {
      recebe = true; // não deu para saber: não barra
      definitivo = false;
    } else {
      try {
        recebe = (await comPrazo(dns.endereco(nome))).length > 0;
      } catch (segunda) {
        recebe = !semResposta(segunda);
        definitivo = semResposta(segunda);
      }
    }
  }
  if (definitivo) guardados.set(nome, { recebe, ate: agora + VALIDADE_MS });
  return recebe;
}

/** Mensagem de erro para o campo de e-mail, ou null se o domínio recebe e-mail (ou não deu para saber). */
export async function mensagemDeDominio(email: string): Promise<string | null> {
  const dominio = email.slice(email.lastIndexOf("@") + 1);
  if (!dominio) return null;
  if (await dominioRecebeEmail(dominio)) return null;
  return `Não encontramos o domínio "${dominio}". Confira se o e-mail está certo.`;
}

/** Só para os testes. */
export function esquecerDominios() {
  guardados.clear();
}
