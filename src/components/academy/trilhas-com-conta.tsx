import { TrilhasDaSemana } from "@/components/academy/trilhas-da-semana";
import { usuarioAtual } from "@/lib/conta/atual";
import type { Semanal } from "@/lib/semanal/esquema";

/** Os roadmaps com o perfil de quem entrou (match e "Seguir"). Chega depois da página, sem atrasá-la. */
export async function TrilhasComConta(dados: Pick<Semanal, "trilhas" | "demanda" | "projetos" | "contagem"> & { urlDoSite?: string }) {
  const pessoa = await usuarioAtual();
  return <TrilhasDaSemana {...dados} perfil={pessoa ? { nivel: pessoa.nivel, stacks: pessoa.stacks } : undefined} />;
}
