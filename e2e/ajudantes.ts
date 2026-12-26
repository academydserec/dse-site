import { expect, type Page } from "@playwright/test";
import { Client } from "pg";

const GOOGLE = "http://localhost:9199";

/** Identidade única por execução, para os testes não esbarrarem em dados de outras rodadas. */
export const novaPessoa = (prefixo: string) => {
  const id = `${prefixo}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return { email: `${id}@exemplo.com`, nome: `Pessoa ${prefixo}`, sub: `sub-${id}` };
};

/** Consulta o banco de teste direto, para conferir o que a tela não mostra (e semear dados). */
export async function sql<T extends Record<string, unknown> = Record<string, unknown>>(consulta: string, params: unknown[] = []) {
  const cliente = new Client({ connectionString: process.env.DATABASE_URL ?? process.env.DATABASE_ADMIN_URL });
  await cliente.connect();
  try {
    return (await cliente.query(consulta, params)).rows as T[];
  } finally {
    await cliente.end();
  }
}

/** Faz o login pela tela, passando pelo "Google" falso. */
export async function entrar(page: Page, pessoa: { email: string; nome: string; sub: string }, { aceitar = true, retorno = "/academy" } = {}) {
  const q = new URLSearchParams({ email: pessoa.email, nome: pessoa.nome, sub: pessoa.sub });
  expect((await fetch(`${GOOGLE}/definir?${q}`)).ok).toBe(true);
  await page.goto(`/conta/entrar?retorno=${encodeURIComponent(retorno)}`);
  if (aceitar) await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Entrar com Google" }).click();
}
