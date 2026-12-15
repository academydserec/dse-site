"use client";

import type {} from "altcha/types/react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { enviarPedidoDeParceria, type Estado } from "@/app/(site)/parcerias/acoes";
import { Campo } from "@/components/campo";
import { aoDigitarTelefone, aoSairDoEndereco } from "@/components/mascaras";
import { useAvisoDeEmail } from "@/components/use-aviso-de-email";
import { LIMITES, TIPOS_DE_PARCEIRO } from "@/lib/parceria/validacao";

const botao =
  "inline-block cursor-pointer rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60";

export function FormularioParceria() {
  const [envio, setEnvio] = useState(0);
  // A chave nova recria o formulário vazio para outro pedido
  return <Formulario key={envio} aoReiniciar={() => setEnvio(envio + 1)} />;
}

function Formulario({ aoReiniciar }: { aoReiniciar: () => void }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(enviarPedidoDeParceria, {
    situacao: "inicial",
  });
  const email = useAvisoDeEmail(estado.situacao === "erro" ? estado.erros?.email : undefined, estado);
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
        <p className="font-semibold">Recebemos o seu pedido. Entraremos em contato por e-mail!</p>
        <button className={botao} type="button" onClick={aoReiniciar}>
          Enviar outro pedido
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
      <Campo nome="organizacao" rotulo="Nome da organização" erro={erros.organizacao}>
        {(a) => <input {...a} autoComplete="organization" maxLength={LIMITES.organizacao} required />}
      </Campo>
      <Campo nome="tipo" rotulo="Tipo de organização" erro={erros.tipo}>
        {(a) => (
          <select {...a} required>
            <option value="">Selecione</option>
            {Object.entries(TIPOS_DE_PARCEIRO).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        )}
      </Campo>
      <Campo nome="contato" rotulo="Seu nome" erro={erros.contato}>
        {(a) => <input {...a} autoComplete="name" maxLength={LIMITES.contato} required />}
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
      <Campo nome="telefone" rotulo="Telefone ou WhatsApp (opcional)" erro={erros.telefone}>
        {(a) => (
          <input
            {...a}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(81) 91234-5678"
            maxLength={LIMITES.telefone}
            onInput={aoDigitarTelefone}
          />
        )}
      </Campo>
      <Campo nome="site" rotulo="Site ou Instagram (opcional)" erro={erros.site}>
        {(a) => (
          <input {...a} type="url" placeholder="https://" maxLength={LIMITES.site} onBlur={aoSairDoEndereco()} />
        )}
      </Campo>
      <Campo nome="mensagem" rotulo="Como você quer apoiar a DSE?" erro={erros.mensagem}>
        {(a) => <textarea {...a} rows={6} maxLength={LIMITES.mensagem} required />}
      </Campo>

      <div>
        <label className="flex items-start gap-3">
          <input
            className="mt-1 size-4 shrink-0"
            type="checkbox"
            name="autoriza"
            required
            aria-invalid={Boolean(erros.autoriza)}
            aria-describedby={erros.autoriza ? "autoriza-erro" : undefined}
          />
          <span>
            Autorizo a DSE a usar estes dados para entrar em contato comigo sobre a parceria.
          </span>
        </label>
        {erros.autoriza && (
          <p className="text-sm text-red-700" id="autoriza-erro">
            {erros.autoriza}
          </p>
        )}
      </div>

      <altcha-widget challenge="/api/altcha" language="pt-br" auto="onfocus" />

      <p className="text-red-700" role="alert">
        {estado.situacao === "erro" ? estado.mensagem : ""}
      </p>
      <button className={`${botao} self-start`} type="submit" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar pedido"}
      </button>
    </form>
  );
}
