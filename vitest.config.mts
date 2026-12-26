import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Os testes de ponta a ponta (e2e/) são do Playwright, rodam com `npm run e2e`
    exclude: ["**/node_modules/**", "e2e/**"],
    // Cada arquivo de teste de banco sobe um PostgreSQL embutido (PGlite) e aplica as migrações;
    // com o computador ocupado isso passa dos 10 s padrão
    hookTimeout: 60_000,
    testTimeout: 30_000,
    coverage: {
      provider: "v8",
      // A lógica do site (regras, validações, banco) fica em src/lib; telas são cobertas pelos testes de ponta a ponta
      include: ["src/lib/**/*.ts"],
      exclude: ["**/*.test.ts", "src/lib/**/opcoes.ts"],
      reporter: ["text-summary", "json-summary"],
      // Piso: a CI falha se a cobertura cair abaixo disto (hoje está em torno de 91% / 83%)
      thresholds: { statements: 85, lines: 85, functions: 85, branches: 75 },
    },
  },
});
