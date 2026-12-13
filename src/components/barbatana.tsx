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
      viewBox="-6 0 62 52"
      width={largura}
      height={altura}
    >
      <path fill="currentColor" d="M-6 52 L4 40 C 12 22 26 8 46 4 C 38 16 38 30 46 40 L56 52 Z" />
    </svg>
  );
}
