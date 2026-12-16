"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";

const itens = [
  { href: "/#comunidade", rotulo: "Somos a DSE" },
  { href: "/#eventos", rotulo: "Eventos" },
  { href: "/#parceiros", rotulo: "Parceiros" },
  { href: "/academy", rotulo: "Academy" },
  { href: "/spotlight", rotulo: "Spotlight" },
  { href: "/forum", rotulo: "Fórum" },
  { href: "/conta", rotulo: "Meu perfil" },
];

const link =
  "block rounded-full px-4 py-3 text-white no-underline focus-visible:outline-white lg:inline-block lg:py-2.5";

/** Menu principal: recolhido atrás de um botão em telas pequenas e em linha nas largas. */
export function Navegacao() {
  const [aberto, setAberto] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <>
      <button
        type="button"
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/40 px-4 text-sm font-semibold text-white focus-visible:outline-white lg:hidden"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto(!aberto)}
      >
        Menu
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <nav
        id={id}
        aria-label="Principal"
        className={`${aberto ? "flex" : "hidden"} w-full flex-col gap-2 lg:flex lg:w-auto lg:flex-row lg:items-center lg:text-sm lg:whitespace-nowrap`}
      >
        <ul className="flex flex-col rounded-3xl bg-white/10 p-1 lg:flex-row">
          {itens.map((i) => (
            <li key={i.href}>
              <Link className={link} href={i.href} onClick={() => setAberto(false)}>
                {i.rotulo}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          className="block rounded-full bg-azul-claro px-6 py-3 text-center font-semibold text-marinho no-underline focus-visible:outline-white"
          href="/eventos/call4papers"
          onClick={() => setAberto(false)}
        >
          Call4Papers
        </Link>
      </nav>
    </>
  );
}
