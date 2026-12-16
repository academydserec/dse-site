/** Selo "Novidades", com um brilho; o ponto pulsa só para quem não pediu menos movimento. */
export function SeloNovidades({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-[#0e1a58] ${className}`}
    >
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="motion-safe:animate-pulse">
        <path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" />
      </svg>
      Novidades
    </span>
  );
}
