import { TrilhasDaSemana } from "@/components/academy/trilhas-da-semana";
import { usuarioAtual } from "@/lib/conta/atual";
import type { Semanal } from "@/lib/semanal/esquema";

/** Os roadmaps sabendo se a pessoa entrou (para oferecer "Salvar"). Chega depois da página, sem atrasá-la. */
export async function TrilhasComConta(dados: Pick<Semanal, "trilhas" | "demanda" | "projetos">) {
  return <TrilhasDaSemana {...dados} logado={Boolean(await usuarioAtual())} />;
}
