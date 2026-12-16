"use client";

import { useOptimistic, useState, useTransition } from "react";
import { concluirEtapa } from "@/app/(site)/conta/acoes";
import { Roadmap } from "@/components/academy/roadmap";
import type { Trilha } from "@/lib/trilhas/trilha";

/** A trilha que a pessoa segue: barra de progresso e etapas que ela vai marcando. */
export function TrilhaEmAndamento({
  id,
  trilha,
  meta,
  concluidasIniciais,
  resumoDoTopo,
}: {
  id: string;
  trilha: Trilha;
  meta: string;
  concluidasIniciais: number[];
  resumoDoTopo: string;
}) {
  const [salvas, setSalvas] = useState(concluidasIniciais);
  // A marcação aparece na hora; se o servidor recusar, volta ao que está salvo
  const [concluidas, marcarNaTela] = useOptimistic(salvas, (atual, { indice, feita }: { indice: number; feita: boolean }) =>
    feita ? [...atual, indice] : atual.filter((i) => i !== indice),
  );
  const [aviso, setAviso] = useState("");
  const [ocupado, iniciar] = useTransition();
  const total = trilha.etapas.length;
  const percentual = Math.round((concluidas.length / total) * 100);

  const marcar = (indice: number, feita: boolean) =>
    iniciar(async () => {
      marcarNaTela({ indice, feita });
      const r = await concluirEtapa(id, indice, feita);
      if ("erro" in r) return setAviso(r.erro);
      setAviso("");
      // Dentro de uma nova transição, para trocar o valor provisório pelo salvo sem piscar
      iniciar(() => setSalvas(r.concluidas));
    });

  return (
    <details>
      <summary className="cursor-pointer">
        <span className="font-bold">{trilha.titulo}</span>
        <span className="ml-2 text-sm text-texto-secundario">{resumoDoTopo}</span>
        <span className="mt-2 flex items-center gap-3">
          <progress className="h-2.5 w-full max-w-80 accent-emerald-600" value={concluidas.length} max={total} aria-label="Progresso na trilha" />
          <span className="text-sm font-semibold whitespace-nowrap">
            {percentual}% · {concluidas.length} de {total} etapas
          </span>
        </span>
      </summary>
      <div className="mt-4">
        {aviso && (
          <p className="mb-3 text-red-700" role="alert">
            {aviso}
          </p>
        )}
        {percentual === 100 && (
          <p className="mb-3 rounded-2xl bg-emerald-100 p-4 font-semibold text-emerald-900" role="status">
            Trilha concluída! Que tal atualizar as suas ferramentas no perfil para melhorar o match?
          </p>
        )}
        <Roadmap trilha={trilha} meta={meta} progresso={{ concluidas, ocupado, marcar }} />
      </div>
    </details>
  );
}
