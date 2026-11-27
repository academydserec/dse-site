import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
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
