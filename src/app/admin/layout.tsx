import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

export default function LayoutAdmin({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className="bg-marinho text-white">
        <nav aria-label="Administração" className="mx-auto flex max-w-240 flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
          <Link className="font-bold text-white no-underline" href="/admin">
            Administração DSE
          </Link>
          <Link className="text-white" href="/admin/propostas">
            Spotlight
          </Link>
          <Link className="text-white" href="/admin/submissoes">
            Call4Papers
          </Link>
          <Link className="ml-auto text-white" href="/">
            Voltar ao site
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-240 px-6 py-10">{children}</main>
    </>
  );
}
