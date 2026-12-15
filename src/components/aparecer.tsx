"use client";

import { useEffect, useRef } from "react";

/**
 * Faz o conteúdo surgir (subindo e ganhando opacidade) quando entra na tela.
 * Sem JavaScript, ou com "reduzir movimento" ativo, o conteúdo fica sempre visível.
 * O estado vai em `data-revelar`, que o CSS de `globals.css` anima.
 */
export function Aparecer({
  como: Tag = "div",
  atraso = 0,
  className,
  children,
}: Readonly<{
  como?: "div" | "li";
  /** Espera, em milissegundos, para criar efeito em sequência entre itens vizinhos. */
  atraso?: number;
  className?: string;
  children: React.ReactNode;
}>) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // O que já está à vista ao abrir a página não precisa surgir
    if (elemento.getBoundingClientRect().top < window.innerHeight * 0.9) return;

    elemento.dataset.revelar = "esconder";
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        elemento.dataset.revelar = "entrar";
        observador.disconnect();
      },
      { threshold: 0.15 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={className}
      style={{ "--atraso": `${atraso}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
