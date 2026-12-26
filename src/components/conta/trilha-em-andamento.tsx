"use client";

import { useOptimistic, useState, useTransition } from "react";
import { adicionarAoPerfil, atualizarMinhaTrilha, concluirEtapa, concluirTopico, guardarRepositorio } from "@/app/(site)/conta/acoes";
import { Roadmap } from "@/components/academy/roadmap";
import { ferramentasParaOPerfil, percentualDaTrilha } from "@/lib/conta/progresso";
import type { Trilha } from "@/lib/trilhas/trilha";

type Marcas = { concluidas: number[]; topicos: string[] };
type Mudanca = { etapa: number; topico?: number; marcado: boolean };

function aplicar(atual: Marcas, { etapa, topico, marcado }: Mudanca): Marcas {
  const trocar = <T,>(lista: T[], item: T) => (marcado ? [...lista.filter((x) => x !== item), item] : lista.filter((x) => x !== item));
  return topico === undefined
    ? { ...atual, concluidas: trocar(atual.concluidas, etapa) }
    : { ...atual, topicos: trocar(atual.topicos, `${etapa}-${topico}`) };
}

/** A trilha que a pessoa segue: barra de progresso, etapas e tópicos marcáveis, repositórios e atualização. */
export function TrilhaEmAndamento({
  id,
  trilha,
  meta,
  resumoDoTopo,
  inicial,
  stacksDoPerfil,
  contagem,
  temVersaoNova,
}: {
  id: string;
  trilha: Trilha;
  meta: string;
  resumoDoTopo: string;
  inicial: Marcas & { repositorios: Record<string, string> };
  stacksDoPerfil: string[];
  contagem: Record<string, number>;
  temVersaoNova: boolean;
}) {
  const [salvas, setSalvas] = useState<Marcas>(inicial);
  // A marcação aparece na hora; se o servidor recusar, volta ao que está salvo
  const [marcas, marcarNaTela] = useOptimistic(salvas, aplicar);
  const [repositorios, setRepositorios] = useState(inicial.repositorios);
  // Se o servidor mudar os links por outro caminho (ex.: removido no portfólio), acompanha sem fechar nem recarregar a trilha
  const doServidor = JSON.stringify(inicial.repositorios);
  const [vistoDoServidor, setVistoDoServidor] = useState(doServidor);
  if (doServidor !== vistoDoServidor) {
    setVistoDoServidor(doServidor);
    setRepositorios(inicial.repositorios);
  }
  const [perfil, setPerfil] = useState(stacksDoPerfil);
  const [aviso, setAviso] = useState("");
  const [ocupado, iniciar] = useTransition();
  const percentual = percentualDaTrilha(trilha.etapas, marcas);

  /** Faz a ação no servidor; mostra o erro, ou aplica o que voltou. */
  function enviar<T extends object>(acao: () => Promise<T | { erro: string }>, deuCerto: (r: T) => void, provisorio?: Mudanca) {
    iniciar(async () => {
      if (provisorio) marcarNaTela(provisorio);
      const r = await acao();
      if ("erro" in r) return setAviso(r.erro as string);
      setAviso("");
      iniciar(() => deuCerto(r as T));
    });
  }

  return (
    <details>
      <summary className="cursor-pointer">
        <span className="font-bold">{trilha.titulo}</span>
        <span className="ml-2 text-sm text-texto-secundario">{resumoDoTopo}</span>
        <span className="mt-2 flex items-center gap-3">
          <progress className="h-2.5 w-full max-w-80 accent-emerald-600" value={percentual} max={100} aria-label="Progresso na trilha" />
          <span className="text-sm font-semibold whitespace-nowrap">
            {percentual}% · {marcas.concluidas.length} de {trilha.etapas.length} etapas
          </span>
        </span>
      </summary>
      <div className="mt-4 flex flex-col gap-3">
        {temVersaoNova && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 p-4 text-sm">
            <span>
              <strong>Há uma versão nova desta trilha.</strong> Atualizar leva o que você já marcou nas etapas e tópicos
              equivalentes e mantém os seus repositórios.
            </span>
            <button
              type="button"
              disabled={ocupado}
              className="cursor-pointer rounded-full bg-azul px-4 py-2 font-semibold text-white disabled:opacity-60"
              // Recarrega: a trilha inteira mudou
              onClick={() => enviar(() => atualizarMinhaTrilha(id), () => window.location.reload())}
            >
              Atualizar minha trilha
            </button>
          </div>
        )}
        {aviso && (
          <p className="text-red-700" role="alert">
            {aviso}
          </p>
        )}
        {percentual === 100 && (
          <p className="rounded-2xl bg-emerald-100 p-4 font-semibold text-emerald-900" role="status">
            Trilha concluída!
          </p>
        )}
        <Roadmap
          trilha={trilha}
          meta={meta}
          contagem={contagem}
          progresso={{
            ...marcas,
            repositorios,
            ocupado,
            marcar: (etapa, marcado) =>
              enviar(() => concluirEtapa(id, etapa, marcado), (r: { concluidas: number[] }) => setSalvas((s) => ({ ...s, concluidas: r.concluidas })), { etapa, marcado }),
            marcarTopico: (etapa, topico, marcado) =>
              enviar(() => concluirTopico(id, etapa, topico, marcado), (r: { topicos: string[] }) => setSalvas((s) => ({ ...s, topicos: r.topicos })), { etapa, topico, marcado }),
            guardarRepositorio: (etapa, link) =>
              enviar(() => guardarRepositorio(id, etapa, link), (r: { repositorios: Record<string, string> }) => setRepositorios(r.repositorios)),
            sugestoes: (etapa) => ferramentasParaOPerfil(trilha.etapas[etapa].ferramentas, perfil),
            adicionarAoPerfil: (ferramentas) =>
              enviar(() => adicionarAoPerfil(ferramentas), (r: { stacks: string[] }) => setPerfil(r.stacks)),
          }}
        />
      </div>
    </details>
  );
}
