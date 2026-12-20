import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Cada arquivo de teste de banco sobe um PostgreSQL embutido (PGlite) e aplica as migrações;
    // com o computador ocupado isso passa dos 10 s padrão
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
