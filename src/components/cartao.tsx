export function Cartao({
  children,
  className = "",
}: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <section
      className={`flex flex-col items-start gap-4 rounded-cartao bg-white p-5 shadow-cartao sm:p-8 lg:p-11 ${className}`}
    >
      {children}
    </section>
  );
}
