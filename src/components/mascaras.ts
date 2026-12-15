import type { FocusEvent, FormEvent } from "react";
import { normalizarEmailDigitado } from "@/lib/email";
import { completarEndereco } from "@/lib/formulario";
import { formatarTelefone, posicaoDoCursor } from "@/lib/telefone";

/** Reescreve o campo mantendo o cursor no mesmo ponto, contado em dígitos ou caracteres úteis. */
function reescrever(campo: HTMLInputElement, novo: string, cursor: number) {
  if (novo === campo.value) return;
  campo.value = novo;
  campo.setSelectionRange(cursor, cursor);
}

/** Máscara de telefone: (81) 91234-5678. */
export function aoDigitarTelefone(e: FormEvent<HTMLInputElement>) {
  const campo = e.currentTarget;
  const antes = campo.value;
  const cursor = campo.selectionStart ?? antes.length;
  const digitosAntes = antes.slice(0, cursor).replace(/\D/g, "").length;
  const depois = formatarTelefone(antes);
  reescrever(campo, depois, posicaoDoCursor(depois, digitosAntes));
}

/** E-mail sem espaços e em minúsculas, sem tirar o cursor do lugar. */
export function aoDigitarEmail(e: FormEvent<HTMLInputElement>) {
  const campo = e.currentTarget;
  const antes = campo.value;
  const cursor = campo.selectionStart ?? antes.length;
  const depois = normalizarEmailDigitado(antes);
  const novoCursor = normalizarEmailDigitado(antes.slice(0, cursor)).length;
  reescrever(campo, depois, novoCursor);
}

/** Ao sair do campo, completa o endereço (https://, ou o link do GitHub a partir de @usuario). */
export const aoSairDoEndereco =
  (github = false) =>
  (e: FocusEvent<HTMLInputElement>) => {
    const campo = e.currentTarget;
    const completo = completarEndereco(campo.value, github);
    if (completo !== campo.value) campo.value = completo;
  };
