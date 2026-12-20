import { describe, expect, it } from "vitest";
import { acharEvento, dataDoEvento, diaEMes, EVENTOS, eventosPassados, gerarIcs, linkDoGoogleAgenda, proximosEventos, type Evento } from "./eventos";

const base: Evento = { slug: "x-2027", nome: "Encontro; com, vírgula", resumo: "Resumo\nem duas linhas", inicio: "2027-03-20T09:00-03:00", local: "Recife/PE", modalidade: "presencial", links: [] };
const diaInteiro: Evento = { ...base, slug: "d-2027", inicio: "2027-03-20" };
const SITE = "https://site.exemplo";

describe("próximos e passados", () => {
  const lista = [base, diaInteiro, { ...base, slug: "a", inicio: "2026-01-10" }, { ...base, slug: "b", inicio: "2027-01-05T19:00-03:00" }];

  it("separa o que já passou do que vem pela frente, em ordem", () => {
    const agora = new Date("2026-12-19T12:00:00Z");
    expect(proximosEventos(agora, lista).map((e) => e.slug)).toEqual(["b", "d-2027", "x-2027"]);
    expect(eventosPassados(agora, lista).map((e) => e.slug)).toEqual(["a"]);
  });

  it("um evento de dia inteiro vale até o fim do dia (horário de Recife)", () => {
    expect(proximosEventos(new Date("2027-03-20T20:00:00Z"), [diaInteiro])).toHaveLength(1);
    expect(proximosEventos(new Date("2027-03-21T03:30:00Z"), [diaInteiro])).toHaveLength(0);
  });

  it("os eventos publicados são todos passados e têm slug único", () => {
    expect(proximosEventos(new Date("2026-12-19T12:00:00Z"))).toEqual([]);
    expect(new Set(EVENTOS.map((e) => e.slug)).size).toBe(EVENTOS.length);
    expect(acharEvento("data-talks-2026")?.nome).toBe("DSE Data Talks");
    expect(acharEvento("nao-existe")).toBeUndefined();
  });
});

describe("datas", () => {
  it("mostra o dia certo, sem mudar com o fuso", () => {
    expect(diaEMes(diaInteiro)).toEqual({ dia: "20", mes: "mar" });
    expect(diaEMes(base)).toEqual({ dia: "20", mes: "mar" });
    expect(dataDoEvento(diaInteiro)).toBe("20 mar 2027");
    expect(dataDoEvento(base)).toContain("09:00");
  });
});

describe("calendário", () => {
  it("gera o .ics com hora em UTC, texto escapado e quebras CRLF", () => {
    const ics = gerarIcs(base, SITE);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20270320T120000Z");
    expect(ics).toContain("DTEND:20270320T150000Z");
    expect(ics).toContain("SUMMARY:Encontro\; com\\, vírgula");
    expect(ics).toContain("UID:x-2027@site.exemplo");
    expect(ics).not.toMatch(/[^\r]\n/);
    for (const linha of ics.split("\r\n")) expect(Buffer.byteLength(linha)).toBeLessThanOrEqual(75);
  });

  it("evento de dia inteiro usa datas, com o fim no dia seguinte", () => {
    const ics = gerarIcs(diaInteiro, SITE);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270320");
    expect(ics).toContain("DTEND;VALUE=DATE:20270321");
  });

  it("não deixa texto de fora injetar linhas no arquivo", () => {
    const ics = gerarIcs({ ...base, nome: "Oi\r\nBEGIN:VEVENT\r\nATTENDEE:x" }, SITE);
    expect(ics.split("\r\n").filter((l) => l.startsWith("BEGIN:VEVENT"))).toHaveLength(1);
  });

  it("monta o link do Google Agenda", () => {
    const u = new URL(linkDoGoogleAgenda(diaInteiro, SITE));
    expect(u.hostname).toBe("calendar.google.com");
    expect(u.searchParams.get("dates")).toBe("20270320/20270321");
    expect(u.searchParams.get("text")).toBe(base.nome);
  });
});
