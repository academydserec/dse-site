import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/saira/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DSE — Comunidade de dados", template: "%s | DSE" },
  description:
    "A comunidade que guia iniciantes e impulsiona profissionais sênior na área de dados.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
