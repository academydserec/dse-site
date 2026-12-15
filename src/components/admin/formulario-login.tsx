"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { type EstadoDoLogin, entrarNaAdministracao } from "@/app/admin/entrar/acoes";
import { Campo } from "@/components/campo";

export function FormularioLogin() {
  const [estado, acao, enviando] = useActionState<EstadoDoLogin, FormData>(entrarNaAdministracao, {});
  const formulario = useRef<HTMLFormElement>(null);

  // Errou? Mantém o e-mail, limpa a senha e volta o cursor para ela
  useEffect(() => {
    if (!estado.erro) return;
    const senha = formulario.current?.querySelector<HTMLInputElement>("#senha");
    if (senha) {
      senha.value = "";
      senha.focus();
    }
  }, [estado]);

  return (
    <form
      className="flex w-full flex-col gap-4"
      ref={formulario}
      // Sem o atributo `action`, o React não apaga os campos depois do envio
      onSubmit={(evento) => {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <Campo nome="email" rotulo="E-mail">
        {(a) => <input {...a} type="email" autoComplete="username" maxLength={254} required />}
      </Campo>
      <Campo nome="senha" rotulo="Senha">
        {(a) => (
          <input {...a} type="password" autoComplete="current-password" maxLength={200} required />
        )}
      </Campo>
      <p className="min-h-6 text-red-700" role="alert">
        {estado.erro}
      </p>
      <button
        className="inline-block cursor-pointer self-start rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        type="submit"
        disabled={enviando}
      >
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
