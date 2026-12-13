export function Cartao({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <section className="flex flex-col items-start gap-4 rounded-cartao bg-white p-8 shadow-cartao sm:p-11">
      {children}
    </section>
  );
}
