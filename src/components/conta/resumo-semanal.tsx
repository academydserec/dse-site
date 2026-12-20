"use client";

import { useState, useTransition } from "react";
import { alterarResumoSemanal } from "@/app/(site)/conta/acoes";
import { AVISO_DO_RESUMO } from "@/lib/resumo/regras";

/** Liga ou desliga o resumo semanal de vagas por e-mail. */
export function ResumoSemanal({ ativoInicial, perfilPreenchido }: { ativoInicial: boolean; perfilPreenchido: boolean }) {
  const [ativo, setAtivo] = useState(ativoInicial);
  const [aviso, setAviso] = useState("");
  const [ocupado, iniciar] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0"
          checked={ativo}
          disabled={ocupado}
          onChange={(e) => {
            const quer = e.target.checked;
            iniciar(async () => {
              const r = await alterarResumoSemanal(quer);
              if ("erro" in r) return setAviso(r.erro);
              setAviso("");
              setAtivo(r.ativo);
            });
          }}
        />
        <span>{AVISO_DO_RESUMO.texto}</span>
      </label>
      {ativo && !perfilPreenchido && (
        <p className="text-sm text-amber-800" role="status">
          Preencha o seu nível e as suas ferramentas: sem isso não há como calcular o match, e nenhum e-mail é enviado.
        </p>
      )}
      {aviso && (
        <p className="text-sm text-red-700" role="alert">
          {aviso}
        </p>
      )}
    </div>
  );
}
