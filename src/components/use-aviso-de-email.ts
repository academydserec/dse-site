import { type FocusEvent, type FormEvent, useState } from "react";
import { mensagemDeEmail } from "@/lib/email";

/**
 * Aviso de e-mail errado na hora, no próprio campo: ao sair dele, enquanto a pessoa corrige e
 * antes de enviar (levando o foco ao campo). Não depende do servidor nem gasta a verificação
 * anti-spam. `aviso`: `undefined` = ainda não conferido; `null` = ok; texto = o problema.
 */
export function useAvisoDeEmail(erroDoServidor?: string) {
  const [aviso, setAviso] = useState<string | null | undefined>(undefined);

  return {
    /** Mensagem a mostrar no campo. Depois que a pessoa mexe, vale só o aviso local. */
    erro: aviso === undefined ? erroDoServidor : (aviso ?? undefined),
    propsDoCampo: {
      onBlur: (e: FocusEvent<HTMLInputElement>) => setAviso(mensagemDeEmail(e.currentTarget.value)),
      onInput: (e: FormEvent<HTMLInputElement>) => {
        if (aviso !== undefined) setAviso(mensagemDeEmail(e.currentTarget.value));
      },
    },
    /** Confere o e-mail antes de enviar; se estiver errado, avisa, foca o campo e devolve false. */
    conferir(formulario: HTMLFormElement, dados: FormData) {
      const problema = mensagemDeEmail(String(dados.get("email") ?? ""));
      setAviso(problema);
      if (problema) formulario.querySelector<HTMLElement>("#email")?.focus();
      return problema === null;
    },
  };
}
