"use client";

import type {} from "altcha/types/react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { enviarProposta, type Estado } from "@/app/(site)/spotlight/acoes";
import { Campo } from "@/components/campo";
import { Contador } from "@/components/contador";
import { aoSairDoEndereco } from "@/components/mascaras";
import { useAvisoDeEmail } from "@/components/use-aviso-de-email";
import {
  AREAS,
  AVISO_DE_PRIVACIDADE,
  AVISO_NOVIDADES,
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

/** Título de cada parte do formulário, com o número em um círculo (como no protótipo). */
function Secao({ numero, titulo }: { numero: number; titulo: string }) {
  return (
    <h2 className="mt-2 flex items-center gap-3 text-xl font-bold">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-azul-suave text-lg text-azul"
      >
        {numero}
      </span>
      {titulo}
    </h2>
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
  const email = useAvisoDeEmail(estado.situacao === "erro" ? estado.erros?.email : undefined, estado);
  const [tipo, setTipo] = useState("palestrar");
  const [tamanhos, setTamanhos] = useState<Record<string, number>>({});
  const formulario = useRef<HTMLFormElement>(null);
  const confirmacao = useRef<HTMLDivElement>(null);

  // Atualiza o contador do campo a cada tecla
  const contar = (nome: string) => ({
    onInput: (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const tamanho = e.currentTarget.value.length;
      setTamanhos((t) => ({ ...t, [nome]: tamanho }));
    },
  });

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
        <p className="text-xl font-bold">Proposta recebida. Obrigado por participar!</p>
        <p className="text-texto-secundario">
          A equipe da DSE vai avaliar a sua proposta e entrar em contato pelo e-mail informado.
        </p>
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
        // Avisa do e-mail na hora, sem gastar a verificação anti-spam nem esperar o servidor
        if (!email.conferirAntesDeEnviar(evento.currentTarget, dados)) return;
        startTransition(() => acao(dados));
      }}
    >
      <Secao numero={1} titulo="Sobre você" />
      <Campo
        nome="nome"
        rotulo="Nome"
        erro={erros.nome}
        dica={<Contador atual={tamanhos.nome ?? 0} maximo={LIMITES.nome} />}
      >
        {(a) => (
          <input {...a} {...contar("nome")} autoComplete="name" maxLength={LIMITES.nome} required />
        )}
      </Campo>
      <Campo nome="email" rotulo="E-mail" erro={email.erro} dica={email.dica}>
        {(a) => (
          <input
            {...a}
            type="text"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="nome@exemplo.com"
            maxLength={LIMITES.email}
            required
            {...email.propsDoCampo}
          />
        )}
      </Campo>
      <Campo nome="linkedinUrl" rotulo="Perfil no LinkedIn (opcional)" erro={erros.linkedinUrl}>
        {(a) => (
          <input
            {...a}
            type="url"
            placeholder="https://www.linkedin.com/in/seu-perfil"
            maxLength={LIMITES.linkedinUrl}
            onBlur={aoSairDoEndereco()}
          />
        )}
      </Campo>
      <Campo nome="cidadeUf" rotulo="Cidade e UF (opcional)" erro={erros.cidadeUf}>
        {(a) => (
          <input {...a} autoComplete="address-level2" placeholder="Recife - PE" maxLength={LIMITES.cidadeUf} />
        )}
      </Campo>
      <Campo nome="nivel" rotulo="Seu nível na área" erro={erros.nivel}>
        {(a) => (
          <select {...a} required>
            <Opcoes opcoes={NIVEIS} />
          </select>
        )}
      </Campo>

      <Secao numero={2} titulo="Sua proposta" />
      <Campo nome="tipo" rotulo="O que você quer fazer?" erro={erros.tipo}>
        {(a) => (
          <select {...a} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <Opcoes opcoes={TIPOS} />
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
                placeholder="Ex.: sábados pela manhã"
                maxLength={LIMITES.disponibilidade}
              />
            )}
          </Campo>
        </>
      )}
      <Campo
        nome="titulo"
        rotulo="Título"
        erro={erros.titulo}
        dica={<Contador atual={tamanhos.titulo ?? 0} maximo={LIMITES.titulo} />}
      >
        {(a) => <input {...a} {...contar("titulo")} maxLength={LIMITES.titulo} required />}
      </Campo>
      <Campo
        nome="resumo"
        rotulo="Resumo"
        erro={erros.resumo}
        dica={<Contador atual={tamanhos.resumo ?? 0} maximo={LIMITES.resumo} />}
      >
        {(a) => (
          <textarea {...a} {...contar("resumo")} rows={6} maxLength={LIMITES.resumo} required />
        )}
      </Campo>

      <Secao numero={3} titulo="Autorizações" />
      {(
        [
          ["maiorDeIdade", "Tenho 18 anos ou mais.", true],
          ["consentimento", AVISO_DE_PRIVACIDADE.texto, true],
          ["novidades", AVISO_NOVIDADES.texto, false],
        ] as const
      ).map(([nome, rotulo, obrigatoria]) => (
        <div key={nome}>
          <label className="flex items-start gap-3">
            <input
              className="mt-1 size-4 shrink-0"
              type="checkbox"
              name={nome}
              required={obrigatoria}
              aria-invalid={nome !== "novidades" && Boolean(erros[nome])}
              aria-describedby={nome !== "novidades" && erros[nome] ? `${nome}-erro` : undefined}
            />
            <span>{rotulo}</span>
          </label>
          {nome !== "novidades" && erros[nome] && (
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
