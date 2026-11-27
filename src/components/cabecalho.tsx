import Image from "next/image";
import Link from "next/link";

const link = "inline-block py-2.5 text-white focus-visible:outline-white";

export function Cabecalho() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 bg-marinho px-6 py-5">
      <Link className={link} href="/">
        <Image
          className="h-auto"
          src="/brand/dse-logo.png"
          alt="DSE — Data Science Engineering Community"
          width={232}
          height={40}
          preload
        />
      </Link>
      <nav className="flex flex-wrap gap-6" aria-label="Principal">
        <Link className={link} href="/">
          Início
        </Link>
        <Link className={link} href="/academy">
          Academy
        </Link>
        <Link className={link} href="/spotlight">
          Quero palestrar
        </Link>
      </nav>
    </header>
  );
}
