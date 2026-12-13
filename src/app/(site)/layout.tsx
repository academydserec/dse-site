import { Rodape } from "@/components/rodape";

export default function LayoutDoSite({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <Rodape />
    </>
  );
}
