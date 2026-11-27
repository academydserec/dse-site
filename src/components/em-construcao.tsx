import { Cartao } from "@/components/cartao";

export function EmConstrucao({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <Cartao>
      <h1 className="text-[2rem] font-bold">{titulo}</h1>
      <p className="text-texto-secundario">{descricao}</p>
      <p className="text-texto-secundario">Página em construção.</p>
    </Cartao>
  );
}
