"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { aceitarRegras, bloquearAutor, criarTopico, denunciar, ocultar, responder, situacaoNoForum, trancar } from "@/lib/forum/banco";
import { ehId, ehModerador, esquemaDeMotivo, esquemaDeResposta, esquemaDeTopico, validar } from "@/lib/forum/regras";
import { permitirAcesso } from "@/lib/limite";
import { RECURSOS } from "@/lib/recursos";

export type EstadoDoForum = { erro?: string; enviado?: number };

const HORA = 60 * 60 * 1000;
const FALHOU = "Não foi possível enviar agora. Tente novamente em instantes.";

/** Quem pode escrever: logada, com as regras aceitas, sem bloqueio e dentro do limite. Devolve o erro em texto. */
async function quemEscreve(escopo: string, maximo: number): Promise<{ id: string } | { erro: string }> {
  if (!RECURSOS.forum) return { erro: "O fórum não está disponível no momento." };
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: "Entre na sua conta para escrever no fórum." };
  const db = getDb();
  const situacao = await situacaoNoForum(db, pessoa.id);
  if (situacao.bloqueada) return { erro: "A sua conta está impedida de escrever no fórum." };
  if (!situacao.aceitou) return { erro: "Aceite as regras do fórum antes de escrever." };
  if (!(await permitirAcesso(db, { escopo, chave: pessoa.id, maximo, janelaMs: HORA }))) {
    return { erro: "Você escreveu muitas vezes em pouco tempo. Tente novamente mais tarde." };
  }
  return { id: pessoa.id };
}

export async function aceitarRegrasDoForum(dados: FormData) {
  const pessoa = await usuarioAtual();
  if (!pessoa || dados.get("aceito") !== "on") return;
  await aceitarRegras(getDb(), pessoa.id);
  revalidatePath("/forum", "layout");
}

export async function abrirTopico(_anterior: EstadoDoForum, dados: FormData): Promise<EstadoDoForum> {
  const v = validar(esquemaDeTopico, Object.fromEntries(dados));
  if (!v.ok) return { erro: v.erro };
  let id: string;
  try {
    const quem = await quemEscreve("forum-topico", 3);
    if ("erro" in quem) return quem;
    id = await criarTopico(getDb(), quem.id, v.dados);
  } catch {
    return { erro: FALHOU };
  }
  revalidatePath("/forum");
  redirect(`/forum/${id}`);
}

export async function enviarResposta(anterior: EstadoDoForum, dados: FormData): Promise<EstadoDoForum> {
  const topicoId = dados.get("topicoId");
  if (!ehId(topicoId)) return { erro: "Tópico inválido." };
  const v = validar(esquemaDeResposta, Object.fromEntries(dados));
  if (!v.ok) return { erro: v.erro };
  try {
    const quem = await quemEscreve("forum-resposta", 20);
    if ("erro" in quem) return quem;
    if ((await responder(getDb(), quem.id, topicoId, v.dados.corpo)) === "fechado") return { erro: "Este tópico não aceita mais respostas." };
  } catch {
    return { erro: FALHOU };
  }
  revalidatePath(`/forum/${topicoId}`);
  return { enviado: (anterior.enviado ?? 0) + 1 };
}

export async function enviarDenuncia(anterior: EstadoDoForum, dados: FormData): Promise<EstadoDoForum> {
  const topicoId = dados.get("topicoId");
  const respostaId = dados.get("respostaId") || null;
  if (!ehId(topicoId) || (respostaId !== null && !ehId(respostaId))) return { erro: "Mensagem inválida." };
  const v = validar(esquemaDeMotivo, dados.get("motivo"));
  if (!v.ok) return { erro: v.erro };
  try {
    const pessoa = await usuarioAtual();
    if (!pessoa) return { erro: "Entre na sua conta para denunciar." };
    const db = getDb();
    if (!(await permitirAcesso(db, { escopo: "forum-denuncia", chave: pessoa.id, maximo: 10, janelaMs: HORA }))) {
      return { erro: "Muitas denúncias em pouco tempo. Tente novamente mais tarde." };
    }
    await denunciar(db, pessoa.id, { topicoId, respostaId, motivo: v.dados });
  } catch {
    return { erro: FALHOU };
  }
  revalidatePath(`/forum/${topicoId}`);
  return { enviado: (anterior.enviado ?? 0) + 1 };
}

// ---- moderação: cada ação confere de novo se a pessoa é moderadora ----

async function souModerador() {
  const pessoa = await usuarioAtual();
  return Boolean(pessoa && ehModerador(pessoa.email));
}

export async function moderarVisibilidade(topicoId: string, respostaId: string | null, oculto: boolean) {
  if (!(await souModerador()) || !ehId(topicoId) || (respostaId !== null && !ehId(respostaId))) return;
  await ocultar(getDb(), topicoId, respostaId, oculto);
  revalidatePath("/forum", "layout");
}

export async function moderarTrancamento(topicoId: string, trancado: boolean) {
  if (!(await souModerador()) || !ehId(topicoId)) return;
  await trancar(getDb(), topicoId, trancado);
  revalidatePath("/forum", "layout");
}

export async function moderarAutor(autorId: string, bloquear: boolean) {
  if (!(await souModerador()) || !ehId(autorId)) return;
  await bloquearAutor(getDb(), autorId, bloquear);
  revalidatePath("/forum", "layout");
}
