import { notFound } from "next/navigation";
import { Suspense } from "react";
import { administradorAtual } from "@/lib/admin/atual";
import { RECURSOS } from "@/lib/recursos";

async function Conferir({ children }: { children: React.ReactNode }) {
  // Para quem não é administradora, a página simplesmente não existe
  if (!RECURSOS.admin || !(await administradorAtual())) notFound();
  return <>{children}</>;
}

/** Mostra o conteúdo só a administradoras; as demais pessoas veem um 404. */
export function SoParaAdministradoras({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
      <Conferir>{children}</Conferir>
    </Suspense>
  );
}

export function EtiquetaDeStatus({ status }: { status: string }) {
  const cor =
    status === "aprovada" ? "bg-emerald-100 text-emerald-900" : status === "recusada" ? "bg-red-100 text-red-900" : status === "em_analise" ? "bg-amber-100 text-amber-900" : "bg-azul-suave text-azul";
  const rotulo = { enviada: "Enviada", em_analise: "Em análise", aprovada: "Aprovada", recusada: "Recusada" }[status] ?? status;
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${cor}`}>{rotulo}</span>;
}
