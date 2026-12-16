import { aceitarRegrasDoForum } from "@/app/(site)/forum/acoes";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { situacaoNoForum } from "@/lib/forum/banco";
import { AVISO_DO_FORUM, REGRAS } from "@/lib/forum/regras";

export function Regras() {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {REGRAS.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}

/** Mostra o formulário (`children`) só a quem pode escrever; às demais, o que falta. */
export async function Participar({ children, retorno }: { children: React.ReactNode; retorno: string }) {
  const pessoa = await usuarioAtual();
  if (!pessoa) {
    return (
      <p>
        <a className="rounded-full bg-azul px-6 py-3 font-semibold text-white no-underline" href={`/conta/entrar?retorno=${encodeURIComponent(retorno)}`}>
          Entrar para participar
        </a>
      </p>
    );
  }
  const { bloqueada, aceitou } = await situacaoNoForum(getDb(), pessoa.id);
  if (bloqueada) return <p className="rounded-2xl bg-red-50 p-4 text-red-800">A sua conta está impedida de escrever no fórum.</p>;
  if (aceitou) return <>{children}</>;

  return (
    <form action={aceitarRegrasDoForum} className="flex flex-col gap-3 rounded-2xl bg-azul-suave p-5">
      <p className="font-semibold">Antes de escrever, leia as regras</p>
      <Regras />
      <label className="flex items-start gap-3">
        <input type="checkbox" name="aceito" required className="mt-1 size-4 shrink-0" />
        <span>{AVISO_DO_FORUM.texto}</span>
      </label>
      <button type="submit" className="cursor-pointer self-start rounded-full bg-azul px-6 py-3 font-semibold text-white">
        Aceitar e participar
      </button>
    </form>
  );
}
