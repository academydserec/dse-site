import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

// ATENÇÃO: proteger com autenticação antes de exibir qualquer dado aqui.
export default function LayoutAdmin({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="mx-auto max-w-240 px-6 py-12">{children}</main>;
}
