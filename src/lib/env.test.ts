import { describe, expect, it } from "vitest";
import { lerEnv } from "./env";

describe("lerEnv", () => {
  it("aceita uma URL do PostgreSQL", () => {
    const url = "postgresql://usuario:senha@127.0.0.1:5432/dse";
    expect(lerEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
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
