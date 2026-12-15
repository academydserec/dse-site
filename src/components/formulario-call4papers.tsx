"use client";

import type {} from "altcha/types/react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { enviarSubmissao, type Estado } from "@/app/(site)/eventos/call4papers/acoes";
import { Campo } from "@/components/campo";
import { AVISO_DADOS, AVISO_TEXTO, LIMITES } from "@/lib/call4papers/avisos";
import { mensagemDeEmail } from "@/lib/email";

const botao =
  "inline-block cursor-pointer rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60";

/** Contador "n/limite": fica vermelho perto do limite. */
function Contador({ atual, maximo }: { atual: number; maximo: number }) {
  return (
    <span className={atual >= maximo * 0.9 ? "font-semibold text-red-700" : undefined}>
      {atual}/{maximo}
    </span>
  );
}

export function FormularioCall4Papers() {
  const [envio, setEnvio] = useState(0);
  // A chave nova recria o formulário vazio para outra submissão
  return <Formulario key={envio} aoReiniciar={() => setEnvio(envio + 1)} />;
}

function Formulario({ aoReiniciar }: { aoReiniciar: () => void }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(enviarSubmissao, {
    situacao: "inicial",
  });
  const [forma, setForma] = useState("resumo");
  const [tamanhos, setTamanhos] = useState<Record<string, number>>({});
  const [erroDeEmail, setErroDeEmail] = useState<string | null>(null);
  // Atualiza o contador do campo a cada tecla
  const contar = (nome: string) => ({
    onInput: (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const tamanho = e.currentTarget.value.length;
      setTamanhos((t) => ({ ...t, [nome]: tamanho }));
    },
  });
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
        <p className="font-semibold">Submissão enviada. Obrigado por participar!</p>
        <button className={botao} type="button" onClick={aoReiniciar}>
          Enviar outra submissão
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
        const problema = mensagemDeEmail(String(dados.get("email") ?? ""));
        if (problema) {
          setErroDeEmail(problema);
          evento.currentTarget.querySelector<HTMLElement>("#email")?.focus();
          return;
        }
        startTransition(() => acao(dados));
      }}
    >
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
      <Campo nome="email" rotulo="E-mail" erro={erroDeEmail ?? erros.email}>
        {(a) => (
          <input
            {...a}
            type="email"
            autoComplete="email"
            placeholder="nome@exemplo.com"
            maxLength={LIMITES.email}
            required
            onBlur={(e) => setErroDeEmail(mensagemDeEmail(e.currentTarget.value))}
            onInput={(e) => erroDeEmail && setErroDeEmail(mensagemDeEmail(e.currentTarget.value))}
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
          />
        )}
      </Campo>

      <Campo nome="githubUrl" rotulo="Perfil no GitHub (opcional)" erro={erros.githubUrl}>
        {(a) => (
          <input
            {...a}
            type="url"
            placeholder="https://github.com/seu-usuario"
            maxLength={LIMITES.githubUrl}
          />
        )}
      </Campo>

      <Campo
        nome="titulo"
        rotulo="Título do trabalho"
        erro={erros.titulo}
        dica={<Contador atual={tamanhos.titulo ?? 0} maximo={LIMITES.titulo} />}
      >
        {(a) => <input {...a} {...contar("titulo")} maxLength={LIMITES.titulo} required />}
      </Campo>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Como você quer enviar o conteúdo?</legend>
        {(
          [
            ["resumo", "Escrever o resumo aqui"],
            ["link", "Enviar um link para o documento completo (Google Docs, GitHub...)"],
          ] as const
        ).map(([valor, rotulo]) => (
          <label className="flex items-center gap-3" key={valor}>
            <input
              className="size-4"
              type="radio"
              name="forma"
              value={valor}
              checked={forma === valor}
              onChange={() => {
                setForma(valor);
                setTamanhos((t) => ({ ...t, resumo: 0 }));
              }}
            />
            {rotulo}
          </label>
        ))}
      </fieldset>

      {forma === "resumo" ? (
        <Campo
          nome="resumo"
          rotulo="Resumo"
          erro={erros.resumo}
          dica={<Contador atual={tamanhos.resumo ?? 0} maximo={LIMITES.resumo} />}
        >
          {(a) => <textarea {...a} {...contar("resumo")} rows={10} maxLength={LIMITES.resumo} />}
        </Campo>
      ) : (
        <Campo nome="link" rotulo="Link do documento" erro={erros.link}>
          {(a) => (
            <input
              {...a}
              type="url"
              placeholder="https://docs.google.com/..."
              maxLength={LIMITES.link}
            />
          )}
        </Campo>
      )}
      {forma === "link" && (
        <div className="-mt-2 rounded-2xl border border-azul-claro bg-azul-suave p-4 text-sm" role="note">
          <p className="font-semibold">Antes de enviar: libere o acesso ao documento</p>
          <p className="mt-1 text-texto-secundario">
            A equipe precisa conseguir abrir o link para avaliar o seu trabalho. Sem a permissão de
            acesso, a submissão não poderá ser avaliada.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-texto-secundario">
            <li>
              <strong>Google Docs ou Drive:</strong> clique em <em>Compartilhar</em>, em{" "}
              <em>Acesso geral</em> escolha <em>Qualquer pessoa com o link</em> e deixe a função como{" "}
              <em>Leitor</em>.
            </li>
            <li>
              <strong>GitHub:</strong> o repositório ou o arquivo precisa ser público.
            </li>
            <li>Abra o link em uma janela anônima para conferir que ele funciona sem login.</li>
          </ul>
        </div>
      )}

      {(
        [
          ["maiorDeIdade", "Tenho 18 anos ou mais."],
          ["autorizaDados", AVISO_DADOS.texto],
          ["autorizaTexto", AVISO_TEXTO.texto],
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
        {enviando ? "Enviando..." : "Enviar submissão"}
      </button>
    </form>
  );
}
