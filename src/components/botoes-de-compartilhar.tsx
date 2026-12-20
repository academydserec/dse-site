"use client";

import { useState } from "react";
import { linksDeCompartilhamento } from "@/lib/compartilhar";

const botao = "inline-flex min-h-10 cursor-pointer items-center rounded-full border border-azul bg-white px-4 py-2 text-sm font-semibold text-azul no-underline";

/** Compartilhar uma página: LinkedIn, WhatsApp, X e copiar o link (no celular, também o menu do aparelho). */
export function BotoesDeCompartilhar({ url, texto }: { url: string; texto: string }) {
  const [aviso, setAviso] = useState("");
  const links = linksDeCompartilhamento(url, texto);
  if (!links) return null;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado!");
    } catch {
      setAviso("Não foi possível copiar. Copie o endereço da barra do navegador.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Compartilhar">
      <span className="text-sm font-semibold">Compartilhar:</span>
      <a className={botao} href={links.linkedin} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
      <a className={botao} href={links.whatsapp} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className={botao} href={links.x} target="_blank" rel="noopener noreferrer">
        X
      </a>
      <button type="button" className={botao} onClick={copiar}>
        Copiar link
      </button>
      <span role="status" className="text-sm text-texto-secundario">
        {aviso}
      </span>
    </div>
  );
}
