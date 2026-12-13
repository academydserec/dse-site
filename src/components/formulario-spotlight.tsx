"use client";

import type {} from "altcha/types/react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { enviarProposta, type Estado } from "@/app/(site)/spotlight/acoes";
import { Campo } from "@/components/campo";
import {
  AREAS,
  AVISO_DE_PRIVACIDADE,
  FORMATOS,
  LIMITES,
  NIVEIS,
  TIPOS,
} from "@/lib/spotlight/opcoes";

const botao =
  "inline-block cursor-pointer rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60";

function Opcoes({ opcoes }: { opcoes: Record<string, string> }) {
  return (
    <>
      <option value="">Selecione</option>
      {Object.entries(opcoes).map(([valor, rotulo]) => (
        <option key={valor} value={valor}>
          {rotulo}
        </option>
      ))}
    </>
  );
}

export function FormularioSpotlight() {
  const [envio, setEnvio] = useState(0);
  // A chave nova recria o formulário vazio para outra proposta
  return <Formulario key={envio} aoReiniciar={() => setEnvio(envio + 1)} />;
}

function Formulario({ aoReiniciar }: { aoReiniciar: () => void }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(enviarProposta, {
    situacao: "inicial",
  });
  const [tipo, setTipo] = useState("palestrar");
  const formulario = useRef<HTMLFormElement>(null);
  const confirmacao = useRef<HTMLDivElement>(null);

  // O widget depende do navegador, então é carregado só no cliente
  useEffect(() => {
    void import("altcha").then(() => import("altcha/i18n/pt-br"));
  }, []);

  useEffect(() => {
    if (estado.situacao === "enviada") confirmacao.current?.focus();
    if (estado.situacao !== "erro") return;
    // A solução anti-spam vale uma vez só: pede outra para o próximo envio
    const widget = formulario.current?.querySelector("altcha-widget");
    (widget as (Element & { reset?: () => void }) | null)?.reset?.();
    formulario.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [estado]);

  if (estado.situacao === "enviada") {
    return (
      <div className="flex flex-col items-start gap-4" ref={confirmacao} tabIndex={-1}>
        <p className="font-semibold">Proposta enviada. Obrigado por participar!</p>
        <button className={botao} type="button" onClick={aoReiniciar}>
          Enviar outra proposta
        </button>
      </div>
    );
  }

  const erros = estado.situacao === "erro" ? (estado.erros ?? {}) : {};

  return (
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
      <Campo nome="tipo" rotulo="O que você quer fazer?" erro={erros.tipo}>
        {(a) => (
          <select {...a} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <Opcoes opcoes={TIPOS} />
          </select>
        )}
      </Campo>
      <Campo nome="nome" rotulo="Nome" erro={erros.nome}>
        {(a) => <input {...a} autoComplete="name" maxLength={LIMITES.nome} required />}
      </Campo>
      <Campo nome="email" rotulo="E-mail" erro={erros.email}>
        {(a) => (
          <input {...a} type="email" autoComplete="email" maxLength={LIMITES.email} required />
        )}
      </Campo>
      <Campo nome="linkedinUrl" rotulo="Perfil no LinkedIn (opcional)" erro={erros.linkedinUrl}>
        {(a) => (
          <input
            {...a}
            type="url"
            placeholder="https://www.linkedin.com/in/seu-perfil"
            maxLength={LIMITES.linkedinUrl}
          />
        )}
      </Campo>
      <Campo nome="cidadeUf" rotulo="Cidade e UF (opcional)" erro={erros.cidadeUf}>
        {(a) => <input {...a} maxLength={LIMITES.cidadeUf} />}
      </Campo>
      <Campo nome="nivel" rotulo="Seu nível" erro={erros.nivel}>
        {(a) => (
          <select {...a} required>
            <Opcoes opcoes={NIVEIS} />
          </select>
        )}
      </Campo>
      <Campo nome="area" rotulo="Área do tema" erro={erros.area}>
        {(a) => (
          <select {...a} required>
            <Opcoes opcoes={AREAS} />
          </select>
        )}
      </Campo>
      {tipo === "palestrar" && (
        <>
          <Campo nome="formato" rotulo="Formato" erro={erros.formato}>
            {(a) => (
              <select {...a} required>
                <Opcoes opcoes={FORMATOS} />
              </select>
            )}
          </Campo>
          <Campo
            nome="disponibilidade"
            rotulo="Disponibilidade (opcional)"
            erro={erros.disponibilidade}
          >
            {(a) => (
              <input
                {...a}
                placeholder="Ex.: terças e quintas à noite"
                maxLength={LIMITES.disponibilidade}
              />
            )}
          </Campo>
        </>
      )}
      <Campo nome="titulo" rotulo="Título" erro={erros.titulo}>
        {(a) => <input {...a} maxLength={LIMITES.titulo} required />}
      </Campo>
      <Campo nome="resumo" rotulo="Resumo" erro={erros.resumo}>
        {(a) => <textarea {...a} rows={6} maxLength={LIMITES.resumo} required />}
      </Campo>

      {(
        [
          ["maiorDeIdade", "Tenho 18 anos ou mais."],
          ["consentimento", AVISO_DE_PRIVACIDADE.texto],
        ] as const
      ).map(([nome, rotulo]) => (
        <div key={nome}>
          <label className="flex items-start gap-3">
            <input
              className="mt-1 size-4 shrink-0"
              type="checkbox"
              name={nome}
              required
              aria-invalid={Boolean(erros[nome])}
              aria-describedby={erros[nome] ? `${nome}-erro` : undefined}
            />
            <span>{rotulo}</span>
          </label>
          {erros[nome] && (
            <p className="text-sm text-red-700" id={`${nome}-erro`}>
              {erros[nome]}
            </p>
          )}
        </div>
      ))}

      <altcha-widget challenge="/api/altcha" language="pt-br" auto="onfocus" />

      <p className="text-red-700" role="alert">
        {estado.situacao === "erro" ? estado.mensagem : ""}
      </p>
      <button className={`${botao} self-start`} type="submit" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar proposta"}
      </button>
    </form>
  );
}
