import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/admin/acesso";
import { gerarCsv, todasParaExportar } from "@/lib/admin/submissoes";

/** Baixa todas as submissões em CSV. Só para quem está logado. */
export async function GET() {
  const usuario = await usuarioAtual();
  if (!usuario) return new Response("Não autorizado.", { status: 401, headers: { "Cache-Control": "no-store" } });

  const csv = gerarCsv(await todasParaExportar(getDb()));
  // Registra o fato (quem e quando), sem dados pessoais
  console.info("Exportação de submissões por", usuario.id);
  const dia = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="submissoes-${dia}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
