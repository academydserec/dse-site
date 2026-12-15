import dados from "@/data/semanal.json";
import { esquemaSemanal, SEMANAL_VAZIO, type Semanal } from "./esquema";

/** O instantâneo da última rotina semanal. Se o arquivo estiver inválido, o site mostra o estado "em breve". */
export function lerSemanal(): Semanal {
  const lido = esquemaSemanal.safeParse(dados);
  if (!lido.success) {
    console.error("src/data/semanal.json inválido");
    return SEMANAL_VAZIO;
  }
  return lido.data;
}
