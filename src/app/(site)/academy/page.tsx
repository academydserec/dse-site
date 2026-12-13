import { notFound } from "next/navigation";
import { RECURSOS } from "@/lib/recursos";
import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Academy" };

export default function Academy() {
  if (!RECURSOS.academy) notFound();
  return <EmConstrucao titulo="DSE Academy" descricao="Trilhas, projetos, cursos e vagas." />;
}
