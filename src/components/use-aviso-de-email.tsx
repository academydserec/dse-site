import { type FocusEvent, type FormEvent, type MouseEvent, useState } from "react";
import { aoDigitarEmail } from "@/components/mascaras";
import { mensagemDeEmail, sugerirEmail } from "@/lib/email";

/**
 * Cuidados com o e-mail digitado, no próprio campo:
 * - fica em minúsculas e sem espaços enquanto a pessoa digita;
 * - avisa na hora quando está errado (ao sair do campo, ao corrigir e antes de enviar);
 * - sugere o domínio certo quando parece um erro de digitação (gmial.com → gmail.com).
 * `aviso`: `undefined` = ainda não conferido; `null` = ok; texto = o problema.
 */
export function useAvisoDeEmail(erroDoServidor?: string, respostaDoServidor?: unknown) {
  const [aviso, setAviso] = useState<string | null | undefined>(undefined);
  const [sugestao, setSugestao] = useState<string | null>(null);
  // Cada resposta nova do servidor volta a valer sobre o aviso local (ex.: "domínio não encontrado")
  const [respostaVista, setRespostaVista] = useState(respostaDoServidor);
  if (respostaDoServidor !== respostaVista) {
    setRespostaVista(respostaDoServidor);
    if (erroDoServidor) {
      setAviso(undefined);
      setSugestao(null);
    }
  }

  const conferir = (valor: string) => {
    const problema = mensagemDeEmail(valor);
    setAviso(problema);
    setSugestao(problema ? null : sugerirEmail(valor));
    return problema;
  };

  return {
    /** Mensagem a mostrar no campo. Depois que a pessoa mexe, vale só o aviso local. */
    erro: aviso === undefined ? erroDoServidor : (aviso ?? undefined),
    propsDoCampo: {
      onBlur: (e: FocusEvent<HTMLInputElement>) => {
        // Erro vindo do servidor continua até a pessoa mexer no campo
        if (aviso === undefined && erroDoServidor) return;
        conferir(e.currentTarget.value);
      },
      onInput: (e: FormEvent<HTMLInputElement>) => {
        aoDigitarEmail(e);
        setSugestao(null);
        if (aviso !== undefined || erroDoServidor) setAviso(mensagemDeEmail(e.currentTarget.value));
      },
    },
    /** "Você quis dizer ...?", com um botão que aplica a correção. */
    dica: sugestao ? (
      <span className="text-sm text-texto-secundario">
        Você quis dizer{" "}
        <button
          type="button"
          className="cursor-pointer font-semibold text-azul underline"
          onClick={(e: MouseEvent<HTMLButtonElement>) => {
            const campo = e.currentTarget.form?.querySelector<HTMLInputElement>("#email");
            if (campo) {
              campo.value = sugestao;
              campo.focus();
            }
            setSugestao(null);
            setAviso(null);
          }}
        >
          {sugestao}
        </button>
        ?
      </span>
    ) : undefined,
    /** Confere o e-mail antes de enviar; se estiver errado, avisa, foca o campo e devolve false. */
    conferirAntesDeEnviar(formulario: HTMLFormElement, dados: FormData) {
      const problema = conferir(String(dados.get("email") ?? ""));
      if (problema) formulario.querySelector<HTMLElement>("#email")?.focus();
      return problema === null;
    },
  };
}
