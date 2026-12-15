import Image from "next/image";
import Link from "next/link";
import { Navegacao } from "@/components/navegacao";

export function Cabecalho() {
  return (
    <header className="mx-auto flex max-w-280 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 sm:px-6 sm:py-5">
      <Link className="block py-1 focus-visible:outline-white" href="/">
        <Image
          className="h-auto w-44 sm:w-58"
          src="/brand/dse-logo.png"
            unoptimized
          alt="DSE — Data Science Engineering Community"
          width={1642}
          height={271}
          preload
        />
      </Link>
      <Navegacao />
    </header>
  );
}
