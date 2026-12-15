import { ROTULOS_DE_STATUS, type StatusDaSubmissao } from "@/lib/admin/submissoes";

const cores: Record<StatusDaSubmissao, string> = {
  enviada: "bg-azul-suave text-azul",
  em_analise: "bg-amber-100 text-amber-900",
  aprovada: "bg-green-100 text-green-900",
  recusada: "bg-red-100 text-red-900",
};

export function EtiquetaDeStatus({ status }: { status: StatusDaSubmissao }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${cores[status]}`}>
      {ROTULOS_DE_STATUS[status]}
    </span>
  );
}
