import { usuarioAtual } from "@/lib/conta/atual";

const classe = "rounded-full bg-white/10 px-4.5 py-2.5 text-white no-underline";

/** "Meu perfil" para quem está logada; "Entrar" para as demais. */
export async function LinkDaConta() {
  const pessoa = await usuarioAtual();
  return pessoa ? (
    <a className={classe} href="/conta">
      Meu perfil
    </a>
  ) : (
    <a className={classe} href="/conta/entrar?retorno=%2Facademy">
      Entrar
    </a>
  );
}
