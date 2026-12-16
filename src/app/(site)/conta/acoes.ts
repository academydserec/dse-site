"use server";

import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { vagaSalva } from "@/db/schema";
import { usuarioAtual } from "@/lib/conta/atual";
import { cookieDeSessao, opcoesDoCookie } from "@/lib/conta/cookies";
import { calcularMatch, lerPerfilProfissional } from "@/lib/conta/match";
import { alternarVagaSalva, excluirTrilha, listarTrilhas, removerVagaSalva, salvarTrilha } from "@/lib/conta/salvos";
import { encerrarSessao } from "@/lib/conta/sessao";
import { excluirPerfil, salvarPerfilProfissional } from "@/lib/conta/usuarios";
import { lerConfigGroq } from "@/lib/env";
import { permitirAcesso } from "@/lib/limite";
import { FalhaDaIA, pedirTrilha } from "@/lib/trilhas/groq";
import { AREAS, HORAS, NIVEIS_DE_TRILHA } from "@/lib/trilhas/opcoes";
import { areaDaVaga } from "@/lib/trilhas/vaga";
import { lerSemanal } from "@/lib/semanal/ler";

export type EstadoDoPerfil = { situacao: "inicial" } | { situacao: "salvo" } | { situacao: "erro"; mensagem: string };
export type EstadoDaTrilha = { situacao: "inicial" } | { situacao: "pronta" } | { situacao: "erro"; mensagem: string };

const HORA = 60 * 60 * 1000;
const NIVEL_DE_ESTUDO = { Estágio: "basico", Júnior: "basico", Pleno: "intermediario", Sênior: "avancado" } as const;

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

/** Trilha para se qualificar a uma vaga salva, considerando o que a pessoa já sabe e o que falta. */
export async function criarTrilhaDaVaga(_anterior: EstadoDaTrilha, dados: FormData): Promise<EstadoDaTrilha> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { situacao: "erro", mensagem: "Entre na sua conta para criar trilhas." };
  const vagaId = Number(dados.get("vagaId"));
  const horas = String(dados.get("horas"));
  if (!Number.isInteger(vagaId) || !(horas in HORAS)) return { situacao: "erro", mensagem: "Revise os campos." };

  const config = lerConfigGroq();
  if (!config) return { situacao: "erro", mensagem: "A criação de trilhas está indisponível agora." };

  const db = getDb();
  try {
    const [vaga] = await db
      .select()
      .from(vagaSalva)
      .where(and(eq(vagaSalva.usuarioId, pessoa.id), eq(vagaSalva.vagaId, vagaId)));
    if (!vaga) return { situacao: "erro", mensagem: "Salve a vaga antes de criar a trilha." };

    if (!(await permitirAcesso(db, { escopo: "trilha-vaga", chave: pessoa.id, maximo: 5, janelaMs: HORA }))) {
      return { situacao: "erro", mensagem: "Você já criou várias trilhas por agora. Tente novamente em uma hora." };
    }
    // Teto diário para toda a comunidade: protege a cota da chave da IA
    if (!(await permitirAcesso(db, { escopo: "trilha-ia-dia", chave: "global", maximo: 300, janelaMs: 24 * HORA }))) {
      return { situacao: "erro", mensagem: "O limite de trilhas de hoje foi atingido. Volte amanhã." };
    }

    const perfil = { nivel: pessoa.nivel, stacks: pessoa.stacks };
    const match = calcularMatch(perfil, { nivel: vaga.nivel, stack: vaga.stack });
    const area = areaDaVaga(vaga.titulo);
    // Só nomes de ferramentas conhecidas (lista fixa): nada digitado livremente entra no pedido
    const objetivo = [
      "Quero me qualificar para a vaga alvo.",
      match.tem.length ? `Já conheço: ${match.tem.join(", ")}.` : "",
      match.faltam.length ? `Preciso aprender: ${match.faltam.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const trilha = await pedirTrilha(
      {
        area,
        nivel: NIVEL_DE_ESTUDO[(pessoa.nivel as keyof typeof NIVEL_DE_ESTUDO) ?? "Júnior"] ?? "basico",
        horas: horas as keyof typeof HORAS,
        objetivo,
        vaga: { titulo: vaga.titulo, empresa: vaga.empresa, nivel: vaga.nivel, stack: vaga.stack },
      },
      config,
    );
    const salva = await salvarTrilha(db, pessoa.id, { vagaId, area, trilha });
    if ("erro" in salva) return { situacao: "erro", mensagem: "Você chegou ao limite de trilhas salvas. Exclua alguma para criar outra." };
    revalidatePath("/conta");
    return { situacao: "pronta" };
  } catch (falha) {
    if (falha instanceof FalhaDaIA) {
      console.error("Trilha da vaga:", falha.motivo);
      return { situacao: "erro", mensagem: falha.motivo === "ocupada" ? "A IA está ocupada. Tente novamente em instantes." : "Não foi possível montar a trilha agora. Tente novamente em alguns minutos." };
    }
    console.error("Falha ao criar trilha da vaga:", falha instanceof Error ? falha.name : "desconhecida");
    return { situacao: "erro", mensagem: "Não foi possível montar a trilha agora. Tente novamente em alguns minutos." };
  }
}

/** Guarda no perfil o roadmap publicado da área e nível. O conteúdo vem do servidor, não do navegador. */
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
