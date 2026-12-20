import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/saira/700.css";
import "./globals.css";
import { URL_DO_SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(URL_DO_SITE),
  openGraph: { type: "website", siteName: "DSE", locale: "pt_BR" },
  twitter: { card: "summary_large_image" },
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
