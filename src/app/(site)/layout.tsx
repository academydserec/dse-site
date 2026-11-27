import { Cabecalho } from "@/components/cabecalho";

export default function LayoutDoSite({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto max-w-240 px-6 py-12">{children}</main>
    </>
  );
}
