import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { administradorAtual } from "@/lib/admin/atual";
import { ehFonte, exportarCsv } from "@/lib/admin/registros";
import { RECURSOS } from "@/lib/recursos";

/** Baixa tudo da fonte em CSV. Só para administradoras; para as demais, a rota não existe. */
export async function GET(_req: Request, { params }: { params: Promise<{ fonte: string }> }) {
  const { fonte } = await params;
  if (!RECURSOS.admin || !ehFonte(fonte) || !(await administradorAtual())) notFound();
  const csv = await exportarCsv(getDb(), fonte);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dse-${fonte}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
