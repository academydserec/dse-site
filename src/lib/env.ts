import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Conexões por instância: use um número pequeno (1 a 3) em hospedagem serverless
  DATABASE_POOL_MAX: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.coerce.number().int().min(1).max(20).optional(),
  ),
});

/** Valida as variáveis de ambiente sem expor valores nas mensagens de erro. */
export function lerEnv(origem: Record<string, string | undefined> = process.env) {
  const resultado = esquema.safeParse(origem);
  if (!resultado.success) {
    const campos = resultado.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${campos}`);
  }
  return resultado.data;
}

const esquemaAltcha = z.object({ ALTCHA_HMAC_SECRET: z.string().min(32) });

/** Separado de `lerEnv` para o banco não depender do segredo do anti-spam. */
export function lerSegredoAltcha(origem: Record<string, string | undefined> = process.env) {
  const resultado = esquemaAltcha.safeParse(origem);
  if (!resultado.success) {
    throw new Error("Variáveis de ambiente ausentes ou inválidas: ALTCHA_HMAC_SECRET");
  }
  return resultado.data.ALTCHA_HMAC_SECRET;
}

const esquemaGroq = z.object({
  GROQ_API_KEY: z.string().min(20),
  GROQ_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(3).default("openai/gpt-oss-120b")),
});

/** Chave e modelo da IA (Groq). Separado de `lerEnv`: sem a chave, só o gerador de trilhas fica indisponível. */
export function lerConfigGroq(origem: Record<string, string | undefined> = process.env) {
  const resultado = esquemaGroq.safeParse(origem);
  if (!resultado.success) return null;
  return { chave: resultado.data.GROQ_API_KEY, modelo: resultado.data.GROQ_MODEL };
}
