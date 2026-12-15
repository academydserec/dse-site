"use client";

import type {} from "altcha/types/react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { gerarTrilha, type Estado } from "@/app/(site)/academy/acoes";
import { TrilhaGerada } from "@/components/academy/trilha-gerada";
import { Campo } from "@/components/campo";
import { Contador } from "@/components/contador";
import { AREAS, AVISO_DA_IA, HORAS, LIMITES, NIVEIS } from "@/lib/trilhas/opcoes";

const botao =
  "inline-block cursor-pointer rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60";

function Opcoes({ opcoes }: { opcoes: Record<string, string> }) {
  return (
    <>
      {Object.entries(opcoes).map(([valor, rotulo]) => (
        <option key={valor} value={valor}>
          {rotulo}
        </option>
      ))}
    </>
  );
}

export function GeradorDeTrilha() {
  const [estado, acao, gerando] = useActionState<Estado, FormData>(gerarTrilha, { situacao: "inicial" });
  const [tamanho, setTamanho] = useState(0);
  const formulario = useRef<HTMLFormElement>(null);
  const resultado = useRef<HTMLDivElement>(null);

  // O widget depende do navegador, então é carregado só no cliente
  useEffect(() => {
    void import("altcha").then(() => import("altcha/i18n/pt-br"));
  }, []);

  useEffect(() => {
    if (estado.situacao === "inicial") return;
    // A solução anti-spam vale uma vez só: pede outra para a próxima trilha
    const widget = formulario.current?.querySelector("altcha-widget");
    (widget as (Element & { reset?: () => void }) | null)?.reset?.();
    if (estado.situacao === "pronta") resultado.current?.focus();
    else formulario.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [estado]);

  const erros = estado.situacao === "erro" ? (estado.erros ?? {}) : {};

  return (
    <div className="flex w-full flex-col gap-6">
      <form
        className="flex w-full flex-col gap-4"
        ref={formulario}
        noValidate
        // Sem o atributo `action`, o React não limpa os campos quando há erro
        onSubmit={(evento) => {
          evento.preventDefault();
          const dados = new FormData(evento.currentTarget);
          startTransition(() => acao(dados));
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="font-semibold">Qual área você quer estudar?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(AREAS).map(([valor, rotulo], i) => (
              <label
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-azul-claro bg-white px-4 py-3 has-checked:border-azul has-checked:bg-azul-suave has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#6F8FF0]"
                key={valor}
              >
                <input className="size-4" type="radio" name="area" value={valor} defaultChecked={i === 0} />
                {rotulo}
              </label>
            ))}
          </div>
          {erros.area && <p className="text-sm text-red-700">{erros.area}</p>}
        </fieldset>

        <Campo nome="nivel" rotulo="Seu nível hoje" erro={erros.nivel}>
          {(a) => (
            <select {...a} defaultValue="basico">
              <Opcoes opcoes={NIVEIS} />
            </select>
          )}
        </Campo>
        <Campo nome="horas" rotulo="Tempo para estudar por semana" erro={erros.horas}>
          {(a) => (
            <select {...a} defaultValue="6">
              <Opcoes opcoes={HORAS} />
            </select>
          )}
        </Campo>
        <Campo
          nome="objetivo"
          rotulo="Seu objetivo (opcional)"
          erro={erros.objetivo}
          dica={<Contador atual={tamanho} maximo={LIMITES.objetivo} />}
        >
          {(a) => (
            <textarea
              {...a}
              rows={3}
              maxLength={LIMITES.objetivo}
              placeholder="Ex.: conseguir a primeira vaga júnior em engenharia de dados"
              onInput={(e) => setTamanho(e.currentTarget.value.length)}
            />
          )}
        </Campo>

        <p className="text-sm text-texto-secundario">{AVISO_DA_IA}</p>
        <altcha-widget challenge="/api/altcha" language="pt-br" auto="onfocus" />
        <p className="text-red-700" role="alert">
          {estado.situacao === "erro" ? estado.mensagem : ""}
        </p>
        <button className={`${botao} self-start`} type="submit" disabled={gerando}>
          {gerando ? "Montando a trilha..." : "Gerar trilha com IA"}
        </button>
      </form>

      <div ref={resultado} tabIndex={-1} aria-live="polite" className="outline-none">
        {estado.situacao === "pronta" && <TrilhaGerada trilha={estado.trilha} area={estado.area} />}
      </div>
    </div>
  );
}
