"use server";

import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { vagaSalva } from "@/db/schema";
import { usuarioAtual } from "@/lib/conta/atual";
import { cookieDeSessao, opcoesDoCookie } from "@/lib/conta/cookies";
import { lerPerfilProfissional } from "@/lib/conta/match";
import { alternarVagaSalva, excluirTrilha, listarTrilhas, marcarEtapa, removerVagaSalva, salvarTrilha } from "@/lib/conta/salvos";
import { encerrarSessao } from "@/lib/conta/sessao";
import { excluirPerfil, salvarPerfilProfissional } from "@/lib/conta/usuarios";
import { permitirAcesso } from "@/lib/limite";
import { AREAS, NIVEIS_DE_TRILHA } from "@/lib/trilhas/opcoes";
import { lerSemanal } from "@/lib/semanal/ler";

export type EstadoDoPerfil = { situacao: "inicial" } | { situacao: "salvo" } | { situacao: "erro"; mensagem: string };

const HORA = 60 * 60 * 1000;

async function limparCookie() {
  (await cookies()).set(cookieDeSessao(), "", opcoesDoCookie(0));
}

export async function sair() {
  const jar = await cookies();
  const token = jar.get(cookieDeSessao())?.value;
  if (token) await encerrarSessao(getDb(), token).catch(() => {});
  await limparCookie();
  redirect("/academy");
}

export async function excluirMeuPerfil() {
  const pessoa = await usuarioAtual();
  if (pessoa) await excluirPerfil(getDb(), pessoa.id);
  await limparCookie();
  redirect("/academy");
}

export async function salvarPerfil(_anterior: EstadoDoPerfil, dados: FormData): Promise<EstadoDoPerfil> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { situacao: "erro", mensagem: "Entre na sua conta para salvar o perfil." };
  const perfil = lerPerfilProfissional(dados.get("nivel"), dados.getAll("stacks"));
  if (!perfil) return { situacao: "erro", mensagem: "Revise o nível e as ferramentas escolhidas." };
  await salvarPerfilProfissional(getDb(), pessoa.id, perfil);
  revalidatePath("/conta");
  return { situacao: "salvo" };
}

/** Salva a vaga (ou tira dos salvos). A vaga é conferida na lista da semana: o navegador não dita o conteúdo. */
export async function alternarVaga(vagaId: number): Promise<{ salva: boolean } | { erro: string }> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: "Entre na sua conta para salvar vagas." };
  if (!Number.isInteger(vagaId) || vagaId <= 0) return { erro: "Vaga inválida." };
  const db = getDb();
  try {
    if (!(await permitirAcesso(db, { escopo: "vaga-salva", chave: pessoa.id, maximo: 120, janelaMs: HORA }))) {
      return { erro: "Muitas ações em pouco tempo. Tente novamente em alguns minutos." };
    }
    const daSemana = lerSemanal().vagas.find((v) => v.id === vagaId);
    if (!daSemana) {
      // Já saiu da lista: dá para tirar dos salvos, mas não para salvar de novo
      const [salva] = await db
        .select({ id: vagaSalva.id })
        .from(vagaSalva)
        .where(and(eq(vagaSalva.usuarioId, pessoa.id), eq(vagaSalva.vagaId, vagaId)));
      if (salva) {
        await removerVagaSalva(db, pessoa.id, vagaId);
        revalidatePath("/conta");
        return { salva: false };
      }
      return { erro: "Essa vaga não está mais na lista." };
    }
    const r = await alternarVagaSalva(db, pessoa.id, daSemana);
    revalidatePath("/conta");
    return "erro" in r ? { erro: "Você chegou ao limite de vagas salvas. Remova alguma para salvar outra." } : r;
  } catch {
    return { erro: "Não foi possível salvar agora. Tente novamente." };
  }
}

export async function removerVaga(vagaId: number) {
  const pessoa = await usuarioAtual();
  if (!pessoa || !Number.isInteger(vagaId)) return;
  await removerVagaSalva(getDb(), pessoa.id, vagaId);
  revalidatePath("/conta");
}

export async function excluirMinhaTrilha(id: string) {
  const pessoa = await usuarioAtual();
  if (!pessoa || !/^[0-9a-f-]{36}$/i.test(id)) return;
  await excluirTrilha(getDb(), pessoa.id, id);
  revalidatePath("/conta");
}

/** Marca ou desmarca uma etapa da trilha que a pessoa está seguindo. */
export async function concluirEtapa(id: string, indice: number, feita: boolean): Promise<{ concluidas: number[] } | { erro: string }> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: "Entre na sua conta para marcar o progresso." };
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(indice)) return { erro: "Etapa inválida." };
  try {
    const concluidas = await marcarEtapa(getDb(), pessoa.id, id, indice, feita === true);
    if (!concluidas) return { erro: "Essa trilha não existe mais." };
    revalidatePath("/conta");
    return { concluidas };
  } catch {
    return { erro: "Não foi possível salvar o progresso agora. Tente novamente." };
  }
}

/** Passa a seguir: guarda no perfil o roadmap publicado da área e nível. O conteúdo vem do servidor, não do navegador. */
export async function salvarRoadmap(area: string, nivel: string): Promise<{ salvo: true } | { erro: string }> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: "Entre na sua conta para salvar o roadmap." };
  if (!Object.hasOwn(AREAS, area) || !Object.hasOwn(NIVEIS_DE_TRILHA, nivel)) return { erro: "Roadmap inválido." };
  const trilha = lerSemanal().trilhas[area as keyof typeof AREAS]?.[nivel as keyof typeof NIVEIS_DE_TRILHA];
  if (!trilha) return { erro: "Esse roadmap não está mais disponível." };

  const db = getDb();
  try {
    const jaTem = (await listarTrilhas(db, pessoa.id)).some((t) => t.area === area && t.titulo === trilha.titulo);
    if (!jaTem) {
      const r = await salvarTrilha(db, pessoa.id, { vagaId: null, area, trilha });
      if ("erro" in r) return { erro: "Você chegou ao limite de trilhas salvas. Exclua alguma no seu perfil." };
      revalidatePath("/conta");
    }
    return { salvo: true };
  } catch {
    return { erro: "Não foi possível salvar agora. Tente novamente." };
  }
}
