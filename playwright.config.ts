import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * Testes de ponta a ponta: sobem o site (modo de desenvolvimento, que aceita o "Google de mentira") e um Google falso
 * e usam um navegador de verdade. Precisam de um PostgreSQL com as migrações aplicadas em DATABASE_URL.
 *
 * Local: defina DATABASE_URL (e, se quiser usar o Edge instalado, PLAYWRIGHT_CHANNEL=msedge) e rode `npm run e2e`.
 */
const banco = process.env.DATABASE_URL ?? process.env.DATABASE_ADMIN_URL ?? "";
const portaDoSite = 3100;
const portaDoGoogle = 9199;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.ts",
  // Fora da pasta do projeto: o servidor de desenvolvimento vigia os arquivos e recarregaria a página no meio do teste
  outputDir: join(process.env.PLAYWRIGHT_SAIDA ?? tmpdir(), "dse-playwright", "resultados"),
  // Os testes compartilham um banco: um de cada vez
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: join(process.env.PLAYWRIGHT_SAIDA ?? tmpdir(), "dse-playwright", "relatorio") }]] : "list",
  use: {
    baseURL: `http://localhost:${portaDoSite}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: "node e2e/google-falso.mjs",
      url: `http://localhost:${portaDoGoogle}/saude`,
      env: { GOOGLE_FALSO_PORTA: String(portaDoGoogle), GOOGLE_CLIENT_SECRET: "segredo-falso-de-teste" },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npx next dev -p ${portaDoSite}`,
      url: `http://localhost:${portaDoSite}/api/health`,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
      env: {
        DATABASE_URL: banco,
        DATABASE_POOL_MAX: "3",
        SITE_URL: `http://localhost:${portaDoSite}`,
        GOOGLE_CLIENT_ID: "cliente-falso-de-teste.apps.googleusercontent.com",
        GOOGLE_CLIENT_SECRET: "segredo-falso-de-teste",
        GOOGLE_OAUTH_TESTE_BASE: `http://localhost:${portaDoGoogle}`,
        ADMIN_EMAILS: "admin-e2e@exemplo.com",
        ALTCHA_HMAC_SECRET: "segredo-de-teste-do-altcha-com-mais-de-32-caracteres",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
