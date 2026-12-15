/** Contador "n/limite": fica vermelho perto do limite. */
export function Contador({ atual, maximo }: { atual: number; maximo: number }) {
  return (
    <span className={atual >= maximo * 0.9 ? "font-semibold text-red-700" : undefined}>
      {atual}/{maximo}
    </span>
  );
}
