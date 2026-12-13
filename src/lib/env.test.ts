import { describe, expect, it } from "vitest";
import { lerEnv } from "./env";

describe("lerEnv", () => {
  it("aceita uma URL do PostgreSQL", () => {
    const url = "postgresql://usuario:senha@127.0.0.1:5432/dse";
    expect(lerEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it("lê o tamanho do pool e rejeita valores fora do limite", () => {
    const url = "postgresql://usuario:senha@127.0.0.1:5432/dse";
    expect(lerEnv({ DATABASE_URL: url, DATABASE_POOL_MAX: "3" }).DATABASE_POOL_MAX).toBe(3);
    expect(lerEnv({ DATABASE_URL: url, DATABASE_POOL_MAX: "" }).DATABASE_POOL_MAX).toBeUndefined();
    expect(() => lerEnv({ DATABASE_URL: url, DATABASE_POOL_MAX: "0" })).toThrow("DATABASE_POOL_MAX");
  });

  it("rejeita variável ausente", () => {
    expect(() => lerEnv({})).toThrow("DATABASE_URL");
  });

  it("rejeita outro protocolo sem mostrar o valor", () => {
    const tentativa = () => lerEnv({ DATABASE_URL: "https://segredo.example" });
    expect(tentativa).toThrow("DATABASE_URL");
    expect(tentativa).not.toThrow("segredo");
  });
});
