import { expect, test } from "@playwright/test";
import { entrar, novaPessoa, sql } from "./ajudantes";

test("sem autorizar o uso dos dados, o perfil não é criado", async ({ page }) => {
  const pessoa = novaPessoa("sem-aceite");
  await entrar(page, pessoa, { aceitar: false });
  await expect(page.locator("p[role=alert]")).toContainText("marque a autorização");
  expect(await sql("select 1 from usuario where email = $1", [pessoa.email])).toHaveLength(0);
  expect(await sql("select 1 from consentimento where email = $1", [pessoa.email])).toHaveLength(0);
});

test("jornada completa: perfil, vaga, match, trilha, portfólio, resumo e exclusão", async ({ page }) => {
  const pessoa = novaPessoa("jornada");
  await entrar(page, pessoa);
  await expect(page).toHaveURL(/\/academy/);
  await expect(page.getByRole("link", { name: "Meu perfil" }).first()).toBeVisible();

  // Salva a primeira vaga
  const primeira = page.locator("#vagas ul > li").first();
  await expect(async () => {
    await primeira.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(primeira.getByRole("button", { name: "Salva" })).toBeVisible({ timeout: 8_000 });
  }).toPass({ timeout: 60_000 });

  // Segue um roadmap
  // Repete o clique se a página ainda não terminou de carregar (seguir é idempotente)
  await expect(async () => {
    await page.locator("#trilhas").getByRole("button", { name: "Seguir esta trilha" }).click();
    await expect(page.locator("#trilhas").getByText("Você está seguindo esta trilha")).toBeVisible({ timeout: 8_000 });
  }).toPass({ timeout: 60_000 });

  // Perfil: nível e ferramentas
  await page.goto("/conta");
  await page.getByLabel("Seu nível").selectOption("Pleno");
  await page.getByLabel("SQL", { exact: true }).check();
  await page.getByLabel("Python", { exact: true }).check();
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByText("Perfil salvo")).toBeVisible();

  // A vaga salva mostra o match e o que falta aprender
  const vaga = page.locator("li[id^=vaga-]").first();
  await expect(vaga).toContainText(/\d+% · Match/);
  await expect(vaga).toContainText("Roadmap indicado");

  // Trilha em andamento: conclui a primeira etapa e registra o repositório
  const trilha = page.locator("#trilhas ~ ul details").first();
  await trilha.locator(":scope > summary").click();
  const etapa = trilha.locator("article ol > li").nth(1);
  await etapa.getByLabel("Concluí esta etapa").check();
  await expect(trilha.locator(":scope > summary")).toContainText("1 de");
  await etapa.getByLabel(/Repositório do seu projeto/).fill("github.com/e2e/projeto");
  await etapa.getByRole("button", { name: "Salvar link" }).click();

  // O projeto aparece no portfólio e pode ser removido, sem perder a etapa concluída
  const portfolio = page.locator("#portfolio ~ ul");
  await expect(portfolio).toContainText("https://github.com/e2e/projeto");
  await portfolio.getByRole("button", { name: /Remover .* do portfólio/ }).click();
  await expect(page.locator("#portfolio ~ p")).toContainText("Ao concluir uma etapa");
  await expect(trilha.locator(":scope > summary")).toContainText("1 de");

  // Resumo semanal: liga e desliga, e o aceite fica registrado
  const resumo = page.getByRole("checkbox", { name: /uma vez por semana/ });
  await resumo.click();
  await expect(resumo).toBeChecked();
  await expect.poll(async () => (await sql("select 1 from consentimento where email = $1 and finalidade = 'resumo_semanal' and revogado_em is null", [pessoa.email])).length).toBe(1);
  await resumo.click();
  await expect(resumo).not.toBeChecked();
  await expect.poll(async () => (await sql("select 1 from consentimento where email = $1 and finalidade = 'resumo_semanal' and revogado_em is null", [pessoa.email])).length).toBe(0);

  // Sai e entra de novo sem precisar autorizar outra vez
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/academy/);
  await entrar(page, pessoa, { aceitar: false, retorno: "/conta" });
  await expect(page.getByRole("heading", { name: `Olá, ${pessoa.nome}` })).toBeVisible();

  // Direito de exclusão: apaga o perfil e os dados
  await page.getByRole("button", { name: "Excluir meu perfil e meus dados" }).click();
  await expect(page).toHaveURL(/\/academy/);
  await expect.poll(async () => (await sql("select 1 from usuario where email = $1", [pessoa.email])).length).toBe(0);
  const aceites = await sql<{ revogado_em: Date | null }>("select revogado_em from consentimento where email = $1 and finalidade = 'perfil_academy'", [pessoa.email]);
  expect(aceites.every((a) => a.revogado_em !== null)).toBe(true);
});
