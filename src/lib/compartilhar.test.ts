import { describe, expect, it } from "vitest";
import { linksDeCompartilhamento } from "./compartilhar";

describe("linksDeCompartilhamento", () => {
  it("codifica o endereço e o texto em cada rede", () => {
    const l = linksDeCompartilhamento("https://site.exemplo/academy?area=ia&nivel=pleno#trilhas", "Roadmap de IA & dados")!;
    expect(l.linkedin).toBe("https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fsite.exemplo%2Facademy%3Farea%3Dia%26nivel%3Dpleno%23trilhas");
    expect(l.x).toContain("text=Roadmap%20de%20IA%20%26%20dados");
    expect(new URL(l.whatsapp).searchParams.get("text")).toBe("Roadmap de IA & dados https://site.exemplo/academy?area=ia&nivel=pleno#trilhas");
  });

  it("recusa o que não é endereço web e corta textos longos", () => {
    for (const ruim of ["javascript:alert(1)", "data:text/html,x", "nao-e-url", ""]) expect(linksDeCompartilhamento(ruim, "x")).toBeNull();
    expect(new URL(linksDeCompartilhamento("https://a.exemplo", "a".repeat(500))!.x).searchParams.get("text")).toHaveLength(200);
  });
});
