import { expect, test } from "@playwright/test";
import { entrar, novaPessoa, sql } from "./ajudantes";

const ADMIN = { email: "admin-e2e@exemplo.com", nome: "Admin E2E", sub: "sub-admin-e2e" };

test.describe.configure({ mode: "serial" });

let titulo = "";
test.beforeAll(async () => {
  titulo = `Proposta E2E ${Date.now()}`;
  const [c] = await sql<{ id: string }>("insert into consentimento (email, finalidade, origem, versao_do_texto) values ($1, 'avaliar_proposta', 'spotlight', 'e2e') returning id", [`autor-${Date.now()}@exemplo.com`]);
  await sql(
    `insert into proposta_palestra (nome, email, maior_de_idade, nivel, tipo, area, formato, titulo, resumo, consentimento_id)
     values ('Autora E2E', 'autora@exemplo.com', true, 'pleno', 'palestrar', 'ia', 'palestra', $1, $2, $3)`,
    [titulo, "Resumo <script>alert(1)</script>", c.id],
  );
  await sql(
    `insert into proposta_palestra (nome, email, maior_de_idade, nivel, tipo, area, formato, titulo, resumo, consentimento_id)
     values ('Outra Autora', 'outra@exemplo.com', true, 'pleno', 'palestrar', 'ia', 'palestra', $1, 'x', $2)`,
    [`=HYPERLINK("http://evil.test") ${titulo}`, c.id],
  );
});

test("quem não é administrador não enxerga a área restrita", async ({ page, request }) => {
  expect((await request.get("/admin/propostas/exportar")).status()).toBe(404);
  const pessoa = novaPessoa("comum");
  await entrar(page, pessoa, { retorno: "/admin" });
  await expect(page.getByText("This page could not be found")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(titulo);
});

test("a administradora vê, busca, muda o status e baixa o CSV sem fórmulas ativas", async ({ page }) => {
  await entrar(page, ADMIN, { retorno: "/admin" });
  await expect(page.getByRole("heading", { name: "Administração" })).toBeVisible();

  await page.goto(`/admin/propostas?busca=${encodeURIComponent(titulo)}`);
  await expect(page.locator("main ul > li")).toHaveCount(2);
  await page.getByRole("link", { name: titulo, exact: true }).click();
  // Texto de quem enviou aparece como texto, nunca como HTML
  await expect(page.locator("article")).toContainText("<script>alert(1)</script>");
  expect(await page.locator("article script").count()).toBe(0);

  await page.getByLabel("Mudar status").selectOption("aprovada");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator("article span").filter({ hasText: "Aprovada" })).toBeVisible();

  const csv = await page.request.get("/admin/propostas/exportar");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(csv.headers()["cache-control"]).toBe("no-store");
  const texto = await csv.text();
  expect(texto).toContain(titulo);
  expect(texto).toContain(`"'=HYPERLINK`);
  expect(texto).not.toContain(`,"=HYPERLINK`);
});
