import { expect, test } from "@playwright/test";

test("a página inicial mostra a DSE, sem o Call4Papers desligado", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Do primeiro passo à liderança em dados");
  await expect(page.locator("body")).not.toContainText("Call4Papers");
  await expect(page.locator("body")).not.toContainText("PGDay");
  await expect(page.getByRole("link", { name: "Academy" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Meu perfil" }).first()).toBeVisible();
});

test("a página do Call4Papers não existe enquanto está desligado", async ({ page }) => {
  const resposta = await page.goto("/eventos/call4papers");
  expect(resposta?.status()).toBe(404);
});

test("a Academy lista vagas, filtra por nível e mostra os roadmaps com compartilhar", async ({ page }) => {
  await page.goto("/academy");
  await expect(page.getByRole("heading", { name: "Portal de Vagas em Dados" })).toBeVisible();
  const vagas = page.locator("#vagas ul > li");
  await expect(vagas.first()).toBeVisible();
  await page.locator("#vagas").getByRole("button", { name: "Pleno", exact: true }).click();
  // Depois do filtro, toda vaga listada é do nível escolhido (confere até a lista estabilizar)
  await expect
    .poll(async () => {
      const textos = await vagas.allInnerTexts();
      return textos.length > 0 && textos.every((t) => t.includes("· Pleno"));
    })
    .toBe(true);

  const roadmaps = page.locator("#trilhas");
  for (const area of ["Engenharia de Dados", "Análise de Dados", "Ciência de Dados", "Inteligência Artificial"]) {
    await expect(roadmaps.getByRole("button", { name: area })).toBeVisible();
  }
  await roadmaps.getByRole("button", { name: "Sênior" }).click();
  const compartilhar = roadmaps.getByRole("group", { name: "Compartilhar" });
  await expect(compartilhar.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", /linkedin\.com\/sharing.*nivel%3Dsenior/);
  await expect(roadmaps.getByText("Ideia de projeto da semana")).toBeVisible();
});

test("eventos: sem próximo evento, explica e mostra as edições passadas", async ({ page }) => {
  await page.goto("/eventos");
  await expect(page.getByText("Ainda não temos um próximo evento")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Edições passadas" })).toBeVisible();
  const resposta = await page.request.get("/eventos/data-talks-2026/calendario.ics");
  expect(resposta.headers()["content-type"]).toContain("text/calendar");
  expect(await resposta.text()).toContain("BEGIN:VCALENDAR");
});

test("A DSE em números mostra só totais", async ({ page }) => {
  await page.goto("/impacto");
  await expect(page.getByRole("heading", { name: "A DSE em números" })).toBeVisible();
  await expect(page.getByText("eventos realizados")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("@");
});

test("prévia para redes sociais, mapa do site e robots", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  expect((await request.get("/opengraph-image")).headers()["content-type"]).toBe("image/png");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/academy");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Disallow: /conta");
});
