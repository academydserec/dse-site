import Image from "next/image";
import Link from "next/link";

const link =
  "inline-block rounded-full px-4 py-2.5 text-white no-underline focus-visible:outline-white";

export function Cabecalho() {
  return (
    <header className="mx-auto flex max-w-280 flex-wrap items-center justify-between gap-4 px-6 py-5">
      <Link className="block py-1 focus-visible:outline-white" href="/">
        <Image
          className="h-auto"
          src="/brand/dse-logo.png"
          alt="DSE — Data Science Engineering Community"
          width={232}
          height={40}
          preload
        />
      </Link>
      <nav className="flex flex-wrap items-center gap-2 text-[15px]" aria-label="Principal">
        <span className="flex flex-wrap rounded-3xl bg-white/10 p-1">
          <Link className={link} href="/#comunidade">
            Somos a DSE
          </Link>
          <Link className={link} href="/#eventos">
            Eventos
          </Link>
          <Link className={link} href="/#parceiros">
            Parceiros
          </Link>
        </span>
        <Link
          className="rounded-full bg-azul-claro px-6 py-3 font-semibold text-marinho no-underline focus-visible:outline-white"
          href="/eventos/call4papers"
        >
          Call4Papers
        </Link>
      </nav>
    </header>
  );
}
