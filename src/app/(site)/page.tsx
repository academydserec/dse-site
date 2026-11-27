import Link from "next/link";
import { Cartao } from "@/components/cartao";

export default function Inicio() {
  return (
    <Cartao>
      <h1 className="text-[2rem] font-bold">Do primeiro passo à liderança em dados</h1>
      <p className="text-texto-secundario">
        A comunidade que guia iniciantes e impulsiona profissionais sênior, equilibrando
        fundamentos, desafios avançados e oportunidades de liderança na área de dados.
      </p>
      <Link
        className="inline-block rounded-full bg-azul px-6 py-3 font-semibold text-white"
        href="/spotlight"
      >
        Quero palestrar
      </Link>
    </Cartao>
  );
}
