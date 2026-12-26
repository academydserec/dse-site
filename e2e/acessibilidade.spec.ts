import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Páginas públicas principais. Falha se houver problema sério ou crítico de acessibilidade (WCAG A e AA).
const PAGINAS = ["/", "/academy", "/eventos", "/impacto", "/spotlight", "/parcerias", "/conta/entrar"];

// O servidor de desenvolvimento compila cada página na primeira visita (e recarrega enquanto isso): visita todas antes
test.beforeAll(async ({ request }) => {
  for (const caminho of PAGINAS) await request.get(caminho, { timeout: 120_000 });
});

for (const caminho of PAGINAS) {
  test(`acessibilidade: ${caminho}`, async ({ page }) => {
    await page.goto(caminho);
    // A abertura animada da página inicial cobre o conteúdo por alguns segundos
    await page.waitForTimeout(5500);
    let graves: string[] = [];
    // Se a página recarregar no meio da análise, tenta de novo
    await expect(async () => {
      const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      graves = resultado.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} elemento(s), ex.: ${v.nodes[0]?.target.join(" ")}`);
    }).toPass({ timeout: 60_000 });
    expect(graves).toEqual([]);
  });
}
