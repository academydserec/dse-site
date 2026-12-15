/** Altura da nadadeira nas unidades do desenho (viewBox). */
const ALTURA_DO_DESENHO = 52;

/**
 * Nadadeira de tubarão da identidade visual. A cor vem do texto (ex.: `text-white`).
 * `saia` (em unidades do desenho) prolonga a base para baixo: quando a nadadeira está sobre uma
 * onda da mesma cor, a saia some dentro da água e cobre qualquer brecha na base.
 */
export function Barbatana({
  largura,
  altura,
  saia = 0,
  className = "",
}: {
  largura: number;
  /** Altura total do SVG em px, já contando a saia. */
  altura: number;
  saia?: number;
  className?: string;
}) {
  const fundo = ALTURA_DO_DESENHO + saia;
  const contorno =
    "M-6 52 C 6 50 12 38 20 26 C 28 13 38 4 52 0 C 46 12 45 30 52 44 C 54 48 56 50 60 52";
  const base = saia > 0 ? ` L60 ${fundo} L-6 ${fundo}` : "";
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox={`-6 0 68 ${fundo}`}
      width={largura}
      height={altura}
    >
      <path fill="currentColor" d={`${contorno}${base} Z`} />
    </svg>
  );
}
