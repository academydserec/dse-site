import { acharEvento, EVENTOS, gerarIcs } from "@/lib/eventos";
import { URL_DO_SITE } from "@/lib/site";

export function generateStaticParams() {
  return EVENTOS.map((e) => ({ slug: e.slug }));
}

/** Arquivo de calendário (.ics) do evento. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const e = acharEvento((await params).slug);
  if (!e) return new Response("Evento não encontrado", { status: 404 });
  return new Response(gerarIcs(e, URL_DO_SITE), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug}.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
