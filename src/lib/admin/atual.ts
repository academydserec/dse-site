import { usuarioAtual } from "../conta/atual";
import { ehAdministrador } from "./acesso";

/** A pessoa logada, se for administradora; senão null. */
export async function administradorAtual() {
  const pessoa = await usuarioAtual();
  return pessoa && ehAdministrador(pessoa.email) ? pessoa : null;
}
