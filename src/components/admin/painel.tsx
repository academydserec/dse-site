import Image from "next/image";
import Link from "next/link";
import { sair } from "@/app/admin/acoes";
import type { UsuarioAdmin } from "@/lib/admin/sessao";

const link =
  "rounded-full px-4 py-2.5 text-sm font-semibold text-white no-underline hover:bg-white/10 focus-visible:outline-white";

/** Moldura das páginas da administração: cabeçalho com menu, quem está logado e o botão de sair. */
export function Painel({
  usuario,
  titulo,
  children,
}: Readonly<{ usuario: UsuarioAdmin; titulo: string; children: React.ReactNode }>) {
  return (
    <>
      <header className="fundo-marca text-white">
        <div className="mx-auto flex max-w-280 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
          <Link className="flex items-center gap-3 focus-visible:outline-white" href="/admin">
            <Image
              className="h-auto w-36"
              src="/brand/dse-logo.png"
              unoptimized
              alt="DSE"
              width={1642}
              height={271}
            />
            <span className="text-sm font-semibold text-azul-claro">Administração</span>
          </Link>
          <nav aria-label="Administração" className="flex flex-wrap items-center gap-1">
            <Link className={link} href="/admin">
              Painel
            </Link>
            <Link className={link} href="/admin/submissoes">
              Submissões
            </Link>
            <form action={sair}>
              <button className={`${link} cursor-pointer`} type="submit">
                Sair
              </button>
            </form>
          </nav>
        </div>
        <p className="mx-auto max-w-280 px-5 pb-3 text-xs text-azul-claro sm:px-6">
          Conectada como {usuario.nome ?? usuario.email}
        </p>
      </header>
      <main className="mx-auto max-w-280 px-5 py-8 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold">{titulo}</h1>
        {children}
      </main>
    </>
  );
}
