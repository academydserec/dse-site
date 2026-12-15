import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

// Não há verificação de login aqui: cada página e cada ação confere a sessão por conta própria
// (um layout não roda de novo quando se navega entre páginas, então não serve de proteção).
export default function LayoutAdmin({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
