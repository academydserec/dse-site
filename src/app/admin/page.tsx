import { notFound } from "next/navigation";
import { RECURSOS } from "@/lib/recursos";
import { EmConstrucao } from "@/components/em-construcao";

export default function Admin() {
  if (!RECURSOS.admin) notFound();
  return <EmConstrucao titulo="Administração" descricao="Área restrita da equipe da DSE." />;
}
