import { Cabecalho } from "@/components/cabecalho";
import { Barbatana } from "@/components/barbatana";
import { Onda } from "@/components/onda";

/** Faixa azul do início de cada página: navegação, título e uma onda até o conteúdo. */
export function Topo({
  children,
  corDaOnda = "text-fundo",
}: Readonly<{ children: React.ReactNode; corDaOnda?: string }>) {
  return (
    <div className="fundo-marca text-white">
      <Cabecalho />
      <section className="mx-auto flex max-w-280 flex-col items-start gap-6 px-5 pb-6 pt-8 sm:px-6 sm:pt-10">
        {children}
      </section>
      <div className="relative">
        <Onda className={corDaOnda} />
        <Barbatana
          className={`nadadeira-nada nadadeira-espelhada pointer-events-none absolute bottom-11 left-[38%] ${corDaOnda}`}
          largura={76}
          altura={58}
        />
      </div>
    </div>
  );
}
