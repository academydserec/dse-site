import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Spotlight" };

export default function Spotlight() {
  return (
    <EmConstrucao
      titulo="Spotlight DSE"
      descricao="Proponha um tema ou uma palestra para os eventos remotos da comunidade."
    />
  );
}
