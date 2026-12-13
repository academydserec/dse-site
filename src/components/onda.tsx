/** Divisória ondulada entre seções. A cor vem do texto (ex.: `text-white`). */
export function Onda({ className = "", invertida = false }: { className?: string; invertida?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`-mb-px block h-[72px] w-full ${className}`}
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
    >
      <path
        fill="currentColor"
        d={
          invertida
            ? "M0 0 L1440 0 L1440 36 C 1200 -8 960 78 700 52 C 440 26 220 -4 0 46 Z"
            : "M0 38 C 220 92 460 4 720 30 C 980 56 1200 96 1440 34 L1440 81 L0 81 Z"
        }
      />
    </svg>
  );
}
