import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { opcoesDeSsl } from "./src/db/ssl";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // Migrações usam o administrador; a aplicação usa DATABASE_URL
  dbCredentials: { url: process.env.DATABASE_ADMIN_URL ?? "", ssl: opcoesDeSsl() },
});
