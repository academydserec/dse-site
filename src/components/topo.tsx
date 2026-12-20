import { Cabecalho } from "@/components/cabecalho";
import { NadadeiraNaOnda } from "@/components/nadadeira-na-onda";
import { Onda } from "@/components/onda";

/** Faixa azul do início de cada página: navegação, título e uma onda até o conteúdo. */
export function Topo({
  children,
  corDaOnda = "text-fundo",
}: Readonly<{ children: React.ReactNode; corDaOnda?: string }>) {
  return (
    <div className="fundo-marca text-white">
      <Cabecalho />
      <section className="mx-auto flex max-w-280 flex-col items-start gap-6 px-5 pb-16 pt-8 sm:px-6 sm:pt-10">
        {children}
      </section>
      <div className="relative">
        <Onda className={corDaOnda} />
        <NadadeiraNaOnda
          onda="principal"
          caixa="inset-x-0 top-0 h-[72px]"
          className={corDaOnda}
          largura={76}
          altura={58}
          movimento={{
            tipo: "vaiEVem",
            ancora: 0.38,
            distancia: 90,
            distanciaCurta: 20,
            periodoMs: 18000,
          }}
        />
      </div>
    </div>
  );
}
