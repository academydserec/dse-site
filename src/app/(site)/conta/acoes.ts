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
import { assinar as assinarResumo, cancelar as cancelarResumo } from "@/lib/resumo/banco";
import { nivelDaTrilha } from "@/lib/conta/progresso";
import { alternarVagaSalva, atualizarTrilha, excluirTrilha, listarTrilhas, marcarEtapa, marcarTopico, removerOutroRepositorio, removerVagaSalva, salvarRepositorio, salvarTrilha } from "@/lib/conta/salvos";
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

const SEM_CONTA = "Entre na sua conta para salvar o progresso.";
const FALHOU = "Não foi possível salvar agora. Tente novamente.";
const SUMIU = "Essa trilha ou etapa não existe mais.";

/** Confere a sessão e o id antes de mexer numa trilha; devolve o texto do erro em vez de lançar. */
async function naMinhaTrilha<T>(id: string, fazer: (usuarioId: string) => Promise<T | { erro: string }>) {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: SEM_CONTA };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { erro: SUMIU };
  try {
    const r = await fazer(pessoa.id);
    revalidatePath("/conta");
    return r;
  } catch {
    return { erro: FALHOU };
  }
}

export async function concluirEtapa(id: string, indice: number, feita: boolean) {
  return naMinhaTrilha<{ concluidas: number[] }>(id, async (usuarioId) => {
    const concluidas = await marcarEtapa(getDb(), usuarioId, id, indice, feita === true);
    return concluidas ? { concluidas } : { erro: SUMIU };
  });
}

export async function concluirTopico(id: string, etapa: number, topico: number, feito: boolean) {
  return naMinhaTrilha<{ topicos: string[] }>(id, async (usuarioId) => {
    const topicos = await marcarTopico(getDb(), usuarioId, id, etapa, topico, feito === true);
    return topicos ? { topicos } : { erro: SUMIU };
  });
}

export async function guardarRepositorio(id: string, etapa: number, link: string) {
  return naMinhaTrilha<{ repositorios: Record<string, string> }>(id, async (usuarioId) => {
    const r = await salvarRepositorio(getDb(), usuarioId, id, etapa, String(link));
    if (r === "link") return { erro: "Use o link https de um repositório do GitHub ou do GitLab, como github.com/voce/projeto." };
    return r ? { repositorios: r } : { erro: SUMIU };
  });
}

/**
 * Tira um projeto do portfólio. `etapa` é a etapa da trilha a que o link pertence; para projetos que sobraram de uma
 * versão anterior da trilha (sem etapa), vale o próprio link. Só mexe nas trilhas da pessoa logada.
 */
export async function removerDoPortfolio(id: string, etapa: number | null, link: string) {
  return naMinhaTrilha<{ ok: true }>(id, async (usuarioId) => {
    const db = getDb();
    const r = etapa === null ? await removerOutroRepositorio(db, usuarioId, id, String(link)) : await salvarRepositorio(db, usuarioId, id, Number(etapa), "");
    return r === null || r === "link" ? { erro: SUMIU } : { ok: true as const };
  });
}

/** Troca a trilha seguida pela versão publicada, mantendo o progresso. */
export async function atualizarMinhaTrilha(id: string) {
  return naMinhaTrilha<{ ok: true }>(id, async (usuarioId) => {
    const db = getDb();
    const linha = (await listarTrilhas(db, usuarioId)).find((t) => t.id === id);
    const publicada = linha && lerSemanal().trilhas[linha.area as keyof typeof AREAS]?.[nivelDaTrilha(linha.conteudo)];
    if (!linha || !publicada) return { erro: "Não há versão nova desta trilha." };
    return (await atualizarTrilha(db, usuarioId, id, publicada)) ? { ok: true as const } : { erro: SUMIU };
  });
}

/** Acrescenta ao perfil ferramentas que a pessoa aprendeu numa etapa. */
export async function adicionarAoPerfil(ferramentas: string[]): Promise<{ stacks: string[] } | { erro: string }> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: SEM_CONTA };
  const perfil = lerPerfilProfissional(pessoa.nivel ?? "", [...pessoa.stacks, ...(Array.isArray(ferramentas) ? ferramentas : [])]);
  if (!perfil) return { erro: "Ferramenta desconhecida." };
  try {
    await salvarPerfilProfissional(getDb(), pessoa.id, perfil);
    revalidatePath("/conta");
    return { stacks: perfil.stacks };
  } catch {
    return { erro: FALHOU };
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
    const jaTem = (await listarTrilhas(db, pessoa.id)).some((t) => t.area === area && nivelDaTrilha(t.conteudo) === nivel);
    if (!jaTem) {
      const r = await salvarTrilha(db, pessoa.id, { vagaId: null, area, trilha, nivel });
      if ("erro" in r) return { erro: "Você chegou ao limite de trilhas salvas. Exclua alguma no seu perfil." };
      revalidatePath("/conta");
    }
    return { salvo: true };
  } catch {
    return { erro: "Não foi possível salvar agora. Tente novamente." };
  }
}

/** Liga ou desliga o resumo semanal de vagas por e-mail (o aceite fica registrado). */
export async function alterarResumoSemanal(ativar: boolean): Promise<{ ativo: boolean } | { erro: string }> {
  const pessoa = await usuarioAtual();
  if (!pessoa) return { erro: SEM_CONTA };
  try {
    const db = getDb();
    if (ativar === true) await assinarResumo(db, pessoa.email);
    else await cancelarResumo(db, pessoa.email);
    revalidatePath("/conta");
    return { ativo: ativar === true };
  } catch {
    return { erro: FALHOU };
  }
}

/** Versão de `removerDoPortfolio` para usar direto em um formulário (que não aceita valor de retorno). */
export async function tirarDoPortfolio(id: string, etapa: number | null, link: string): Promise<void> {
  await removerDoPortfolio(id, etapa, link);
}
