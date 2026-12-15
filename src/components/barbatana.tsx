/** Nadadeira de tubarão da identidade visual. A cor vem do texto (ex.: `text-white`). */
export function Barbatana({
  largura,
  altura,
  className = "",
}: {
  largura: number;
  altura: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="-6 0 68 52"
      width={largura}
      height={altura}
    >
      <path fill="currentColor" d="M-6 52 C 6 50 12 38 20 26 C 28 13 38 4 52 0 C 46 12 45 30 52 44 C 54 48 56 50 60 52 Z" />
    </svg>
  );
}
