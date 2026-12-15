"use client";

import { startTransition, useActionState } from "react";
import { salvarPerfil, type EstadoDoPerfil } from "@/app/(site)/conta/acoes";
import { classeDeCampo } from "@/components/campo";
import { NIVEIS_DO_PERFIL } from "@/lib/conta/match";
import { STACKS_CONHECIDAS } from "@/lib/vagas/tratar";

/** Nível e ferramentas da pessoa: base do match com as vagas salvas. */
export function FormularioDePerfil({ nivel, stacks }: { nivel: string | null; stacks: string[] }) {
  const [estado, acao, salvando] = useActionState<EstadoDoPerfil, FormData>(salvarPerfil, { situacao: "inicial" });

  return (
    <form
      // Sem o atributo `action`, o React não limpa os campos depois de enviar
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
      className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="font-semibold" htmlFor="nivel">
          Seu nível
        </label>
        <select id="nivel" name="nivel" defaultValue={nivel ?? ""} className={`${classeDeCampo} sm:max-w-xs`}>
          <option value="">Não informar</option>
          {NIVEIS_DO_PERFIL.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Ferramentas que você já usa</legend>
        <div className="flex flex-wrap gap-2">
          {STACKS_CONHECIDAS.map((s) => (
            <label
              key={s}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-azul-claro bg-white px-4 py-2 has-checked:border-azul has-checked:bg-azul-suave has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#6F8FF0]"
            >
              <input className="size-4" type="checkbox" name="stacks" value={s} defaultChecked={stacks.includes(s)} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="text-red-700" role="alert">
        {estado.situacao === "erro" ? estado.mensagem : ""}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={salvando}
          className="cursor-pointer rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          {salvando ? "Salvando..." : "Salvar perfil"}
        </button>
        <p role="status" className="text-sm text-texto-secundario">
          {estado.situacao === "salvo" ? "Perfil salvo. O match das suas vagas foi atualizado." : ""}
        </p>
      </div>
    </form>
  );
}
