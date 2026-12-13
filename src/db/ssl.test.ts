import { describe, expect, it } from "vitest";
import { opcoesDeSsl } from "./ssl";

describe("opcoesDeSsl", () => {
  it("não usa SSL por padrão", () => {
    expect(opcoesDeSsl({})).toBeUndefined();
    expect(opcoesDeSsl({ DATABASE_SSL: "" })).toBeUndefined();
  });

  it("require criptografa sem conferir o certificado", () => {
    expect(opcoesDeSsl({ DATABASE_SSL: "require" })).toEqual({ rejectUnauthorized: false });
  });

  it("verify exige o arquivo do certificado", () => {
    expect(() => opcoesDeSsl({ DATABASE_SSL: "verify" })).toThrow("DATABASE_SSL_CA_FILE");
  });

  it("recusa valores desconhecidos", () => {
    expect(() => opcoesDeSsl({ DATABASE_SSL: "talvez" })).toThrow("DATABASE_SSL");
  });
});
