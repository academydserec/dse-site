import { describe, expect, it } from "vitest";
import { buscarChamada, chamadaAberta } from "./chamadas";

describe("chamadaAberta", () => {
  const agora = new Date("2026-06-01T12:00:00-03:00");

  it("fica fechada enquanto o prazo não for informado", () => {
    expect(chamadaAberta({ prazoFinal: null }, agora)).toBe(false);
    expect(chamadaAberta({ prazoFinal: "lixo" }, agora)).toBe(false);
  });

  it("abre até o prazo e fecha depois", () => {
    expect(chamadaAberta({ prazoFinal: "2026-06-01T23:59:00-03:00" }, agora)).toBe(true);
    expect(chamadaAberta({ prazoFinal: "2026-06-01T11:59:00-03:00" }, agora)).toBe(false);
  });
});

describe("buscarChamada", () => {
  it("só reconhece chamadas cadastradas", () => {
    expect(buscarChamada("pgday-recife-2027")?.nome).toBe("PGDay Recife 2027");
    for (const invalida of ["toString", "__proto__", "", null, 1]) {
      expect(buscarChamada(invalida)).toBeNull();
    }
  });
});
