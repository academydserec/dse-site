import { beforeEach, describe, expect, it, vi } from "vitest";
import { dominioRecebeEmail, esquecerDominios } from "./dominio-de-email";

const erroDns = (code: string) => Object.assign(new Error(code), { code });

function dns(mx: () => Promise<{ exchange: string }[]>, endereco: () => Promise<unknown[]> = () => Promise.reject(erroDns("ENOTFOUND"))) {
  return { mx: vi.fn(mx), endereco: vi.fn(endereco) };
}

describe("dominioRecebeEmail", () => {
  beforeEach(esquecerDominios);

  it("aceita domínio com MX", async () => {
    expect(await dominioRecebeEmail("exemplo.com", dns(async () => [{ exchange: "mx.exemplo.com" }]))).toBe(true);
  });

  it("recusa domínio que não existe", async () => {
    const r = dns(() => Promise.reject(erroDns("ENOTFOUND")));
    expect(await dominioRecebeEmail("ifos-inexistente.com", r)).toBe(false);
  });

  it("sem MX, aceita se o domínio tem endereço (regra do SMTP)", async () => {
    const r = dns(() => Promise.reject(erroDns("ENODATA")), async () => ["1.2.3.4"]);
    expect(await dominioRecebeEmail("so-com-a.com", r)).toBe(true);
  });

  it("recusa MX nulo, que declara que o domínio não recebe e-mail", async () => {
    expect(await dominioRecebeEmail("sem-email.com", dns(async () => [{ exchange: "." }]))).toBe(false);
  });

  it("não barra quando o DNS falha ou demora", async () => {
    expect(await dominioRecebeEmail("a.com", dns(() => Promise.reject(erroDns("ESERVFAIL"))))).toBe(true);
    const r = dns(async () => { throw erroDns("ENODATA"); }, () => Promise.reject(erroDns("ETIMEOUT")));
    expect(await dominioRecebeEmail("b.com", r)).toBe(true);
  });

  it("não consulta o DNS para provedores conhecidos e guarda a resposta", async () => {
    const r = dns(() => Promise.reject(erroDns("ENOTFOUND")));
    expect(await dominioRecebeEmail("gmail.com", r)).toBe(true);
    expect(r.mx).not.toHaveBeenCalled();
    await dominioRecebeEmail("repetido.com", r);
    await dominioRecebeEmail("repetido.com", r);
    expect(r.mx).toHaveBeenCalledTimes(1);
  });
});
