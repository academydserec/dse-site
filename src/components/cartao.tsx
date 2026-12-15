export function Cartao({
  children,
  className = "",
}: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <section
      className={`flex flex-col items-start gap-4 rounded-cartao bg-white p-8 shadow-cartao sm:p-11 ${className}`}
    >
      {children}
    </section>
  );
}
