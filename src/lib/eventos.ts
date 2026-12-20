/**
 * Eventos da DSE. Para anunciar um novo evento, acrescente um item em EVENTOS: ele aparece sozinho como "próximo
 * evento" na página inicial, ganha uma página e um arquivo de calendário, e passa para "edições passadas" depois.
 *
 * `inicio` e `fim`: "AAAA-MM-DD" (dia inteiro) ou data e hora com fuso, como "2027-03-20T09:00-03:00".
 */
export type Evento = {
  slug: string;
  nome: string;
  resumo: string;
  inicio: string;
  fim?: string;
  local: string;
  modalidade: "presencial" | "remoto" | "hibrido";
  links: { rotulo: string; url: string }[];
};

export const EVENTOS: Evento[] = [
  {
    slug: "ia-na-pratica-2026",
    nome: "IA na Prática: do zero ao seu primeiro assistente inteligente",
    resumo: "Oficina presencial para criar o primeiro assistente inteligente, do zero.",
    inicio: "2026-11-28",
    local: "OCCA – Hub de Inovação, Olinda/PE",
    modalidade: "presencial",
    links: [{ rotulo: "Ver página na Even3", url: "https://www.even3.com.br/ia-na-pratica-do-zero-ao-seu-primeiro-assistente-inteligente-798511/" }],
  },
  {
    slug: "data-talks-2026",
    nome: "DSE Data Talks",
    resumo: "Palestras e painéis sobre dados, analytics e IA, em Recife.",
    inicio: "2026-08-22",
    local: "Recife/PE",
    modalidade: "presencial",
    links: [
      { rotulo: "Ver todas as fotos", url: "https://drive.google.com/drive/folders/1aKUwsI6tQmDqE8Kov_8q7qozL_V84bj7?usp=sharing" },
      { rotulo: "Ver evento no Sympla", url: "https://www.sympla.com.br/evento/dse-data-talks/3446996" },
    ],
  },
];

export const ROTULO_DA_MODALIDADE = { presencial: "presencial", remoto: "remoto", hibrido: "híbrido" } as const;

const DIA = 24 * 60 * 60 * 1000;
const ehDiaInteiro = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Instante de começo e de fim. Dia inteiro: meio-dia UTC (para o dia não mudar com o fuso) até o dia seguinte. */
function periodo(e: Evento) {
  if (ehDiaInteiro(e.inicio)) {
    const [a, m, d] = e.inicio.split("-").map(Number);
    const ini = Date.UTC(a, m - 1, d);
    const ultimo = e.fim && ehDiaInteiro(e.fim) ? Date.parse(e.fim) : ini;
    return { inicio: ini, fim: ultimo + DIA, diaInteiro: true };
  }
  const ini = Date.parse(e.inicio);
  return { inicio: ini, fim: e.fim ? Date.parse(e.fim) : ini + 3 * 60 * 60 * 1000, diaInteiro: false };
}

/** Eventos que ainda não acabaram, do mais próximo para o mais distante. */
export function proximosEventos(agora: Date, lista = EVENTOS) {
  // Para dia inteiro, vale até o fim do dia no horário de Recife (UTC-3)
  return lista.filter((e) => periodo(e).fim + (periodo(e).diaInteiro ? 3 * 60 * 60 * 1000 : 0) > agora.getTime()).sort((a, b) => periodo(a).inicio - periodo(b).inicio);
}

/** Eventos que já aconteceram, do mais recente para o mais antigo. */
export function eventosPassados(agora: Date, lista = EVENTOS) {
  const futuros = new Set(proximosEventos(agora, lista).map((e) => e.slug));
  return lista.filter((e) => !futuros.has(e.slug)).sort((a, b) => periodo(b).inicio - periodo(a).inicio);
}

export const acharEvento = (slug: string) => EVENTOS.find((e) => e.slug === slug);

/** "28 nov 2026" (dia inteiro) ou "28 nov 2026, 09:00" (com hora, no horário de Recife). */
export function dataDoEvento(e: Evento) {
  const p = periodo(e);
  const opcoes: Intl.DateTimeFormatOptions = p.diaInteiro
    ? { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
    : { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Recife" };
  return new Intl.DateTimeFormat("pt-BR", opcoes).format(p.inicio).replaceAll(".", "").replaceAll(" de ", " ");
}

/** Dia e mês abreviado, para o círculo do cartão. */
export function diaEMes(e: Evento) {
  const p = periodo(e);
  const fuso = p.diaInteiro ? "UTC" : "America/Recife";
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", timeZone: fuso }).format(p.inicio);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: fuso }).format(p.inicio).replace(".", "");
  return { dia, mes };
}

// ---- calendário ----

const dois = (n: number) => String(n).padStart(2, "0");
const dataIcs = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}${dois(d.getUTCMonth() + 1)}${dois(d.getUTCDate())}`;
};
const horaIcs = (t: number) => {
  const d = new Date(t);
  return `${dataIcs(t)}T${dois(d.getUTCHours())}${dois(d.getUTCMinutes())}${dois(d.getUTCSeconds())}Z`;
};

const escaparIcs = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Quebra linhas com mais de 75 bytes, como o formato iCalendar exige (continuação começa com um espaço). */
function dobrar(linha: string) {
  const partes: string[] = [];
  let atual = "";
  let bytes = 0;
  for (const c of linha) {
    const n = Buffer.byteLength(c);
    if (bytes + n > (partes.length === 0 ? 75 : 74)) {
      partes.push(atual);
      atual = "";
      bytes = 0;
    }
    atual += c;
    bytes += n;
  }
  partes.push(atual);
  return partes.join("\r\n ");
}

/** Arquivo .ics do evento (abre em Google Agenda, Outlook, Apple Calendário...). */
export function gerarIcs(e: Evento, siteUrl: string) {
  const p = periodo(e);
  const quando = p.diaInteiro
    ? [`DTSTART;VALUE=DATE:${dataIcs(p.inicio)}`, `DTEND;VALUE=DATE:${dataIcs(p.fim)}`]
    : [`DTSTART:${horaIcs(p.inicio)}`, `DTEND:${horaIcs(p.fim)}`];
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DSE//Eventos//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.slug}@${new URL(siteUrl).hostname}`,
    `DTSTAMP:${horaIcs(p.inicio)}`,
    ...quando,
    `SUMMARY:${escaparIcs(e.nome)}`,
    `LOCATION:${escaparIcs(e.local)}`,
    `DESCRIPTION:${escaparIcs(`${e.resumo}\n${siteUrl}/eventos/${e.slug}`)}`,
    `URL:${siteUrl}/eventos/${e.slug}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return linhas.map(dobrar).join("\r\n") + "\r\n";
}

/** Link para adicionar o evento direto no Google Agenda. */
export function linkDoGoogleAgenda(e: Evento, siteUrl: string) {
  const p = periodo(e);
  const datas = p.diaInteiro ? `${dataIcs(p.inicio)}/${dataIcs(p.fim)}` : `${horaIcs(p.inicio)}/${horaIcs(p.fim)}`;
  const url = new URL("https://calendar.google.com/calendar/render");
  url.search = new URLSearchParams({ action: "TEMPLATE", text: e.nome, dates: datas, location: e.local, details: `${e.resumo}\n${siteUrl}/eventos/${e.slug}` }).toString();
  return url.href;
}
