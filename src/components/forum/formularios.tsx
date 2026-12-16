"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { abrirTopico, enviarDenuncia, enviarResposta, type EstadoDoForum } from "@/app/(site)/forum/acoes";
import { classeDeCampo } from "@/components/campo";
import { CATEGORIAS, LIMITES_DO_FORUM } from "@/lib/forum/regras";

const botao = "cursor-pointer self-start rounded-full bg-azul px-6 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60";

/** Envia sem o atributo `action`, para o React não apagar o que foi escrito quando há erro. */
const aoEnviar = (acao: (d: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const dados = new FormData(e.currentTarget);
  startTransition(() => acao(dados));
};

export function FormularioDeTopico() {
  const [estado, acao, enviando] = useActionState<EstadoDoForum, FormData>(abrirTopico, {});
  return (
    <form className="flex w-full flex-col gap-3" onSubmit={aoEnviar(acao)}>
      <label className="flex flex-col gap-1 font-semibold">
        Categoria
        <select name="categoria" className={`${classeDeCampo} font-normal sm:max-w-xs`}>
          {Object.entries(CATEGORIAS).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-semibold">
        Título
        <input name="titulo" maxLength={LIMITES_DO_FORUM.titulo} className={`${classeDeCampo} font-normal`} />
      </label>
      <label className="flex flex-col gap-1 font-semibold">
        Mensagem
        <textarea name="corpo" rows={6} maxLength={LIMITES_DO_FORUM.corpo} className={`${classeDeCampo} font-normal`} />
      </label>
      <p className="text-red-700" role="alert">
        {estado.erro}
      </p>
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Publicando..." : "Publicar tópico"}
      </button>
    </form>
  );
}

export function FormularioDeResposta({ topicoId }: { topicoId: string }) {
  const [estado, acao, enviando] = useActionState<EstadoDoForum, FormData>(enviarResposta, {});
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.enviado) formulario.current?.reset();
  }, [estado.enviado]);
  return (
    <form ref={formulario} className="flex w-full flex-col gap-3" onSubmit={aoEnviar(acao)}>
      <input type="hidden" name="topicoId" value={topicoId} />
      <label className="flex flex-col gap-1 font-semibold">
        Sua resposta
        <textarea name="corpo" rows={4} maxLength={LIMITES_DO_FORUM.resposta} className={`${classeDeCampo} font-normal`} />
      </label>
      <p className="text-red-700" role="alert">
        {estado.erro}
      </p>
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Enviando..." : "Responder"}
      </button>
    </form>
  );
}

export function Denunciar({ topicoId, respostaId }: { topicoId: string; respostaId?: string }) {
  const [estado, acao, enviando] = useActionState<EstadoDoForum, FormData>(enviarDenuncia, {});
  if (estado.enviado) {
    return (
      <p className="text-sm text-texto-secundario" role="status">
        Denúncia enviada para a moderação.
      </p>
    );
  }
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-texto-secundario underline">Denunciar</summary>
      <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={aoEnviar(acao)}>
        <input type="hidden" name="topicoId" value={topicoId} />
        <input type="hidden" name="respostaId" value={respostaId ?? ""} />
        <label className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
          Motivo
          <input name="motivo" maxLength={LIMITES_DO_FORUM.motivo} className={classeDeCampo} />
        </label>
        <button type="submit" disabled={enviando} className="cursor-pointer rounded-full border border-azul px-4 py-2 font-semibold disabled:opacity-60">
          Enviar denúncia
        </button>
        <p className="w-full text-red-700" role="alert">
          {estado.erro}
        </p>
      </form>
    </details>
  );
}
