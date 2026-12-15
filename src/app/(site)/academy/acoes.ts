"use server";

import { headers } from "next/headers";
import { getDb } from "@/db";
import { conferirSolucao } from "@/lib/altcha";
import { lerConfigGroq, lerSegredoAltcha } from "@/lib/env";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";
import { RECURSOS } from "@/lib/recursos";
import { FalhaDaIA, pedirTrilha } from "@/lib/trilhas/groq";
import type { AREAS } from "@/lib/trilhas/opcoes";
import type { Trilha } from "@/lib/trilhas/trilha";
import { type Erros, validarPedido } from "@/lib/trilhas/validacao";

export type Estado =
  | { situacao: "inicial" }
  | { situacao: "pronta"; trilha: Trilha; area: keyof typeof AREAS }
  | { situacao: "erro"; mensagem: string; erros?: Erros };

const erro = (mensagem: string, erros?: Erros): Estado => ({ situacao: "erro", mensagem, erros });

const HORA = 60 * 60 * 1000;

export async function gerarTrilha(_anterior: Estado, dados: FormData): Promise<Estado> {
  if (!RECURSOS.academy) return erro("O gerador de trilhas não está disponível no momento.");

  const validacao = validarPedido(dados);
  if (!validacao.ok) return erro("Revise os campos destacados.", validacao.erros);

  const config = lerConfigGroq();
  if (!config) {
    console.error("Gerador de trilhas: GROQ_API_KEY ausente");
    return erro("O gerador de trilhas está indisponível agora. Tente novamente mais tarde.");
  }

  try {
    const db = getDb();
    if (!(await conferirSolucao(db, lerSegredoAltcha(), dados.get("altcha")))) {
      return erro("Confirme a verificação anti-spam e envie novamente.");
    }
    const ip = ipDoCliente(await headers());
    if (!(await permitirAcesso(db, { escopo: "trilha-ia", chave: ip, maximo: 3, janelaMs: HORA }))) {
      return erro("Você já gerou várias trilhas por agora. Tente novamente em uma hora.");
    }
    // Teto diário para toda a comunidade: protege a cota da chave da IA
    if (!(await permitirAcesso(db, { escopo: "trilha-ia-dia", chave: "global", maximo: 300, janelaMs: 24 * HORA }))) {
      return erro("O gerador atingiu o limite de hoje. Volte amanhã.");
    }

    const trilha = await pedirTrilha(validacao.pedido, config);
    return { situacao: "pronta", trilha, area: validacao.pedido.area };
  } catch (falha) {
    if (falha instanceof FalhaDaIA) {
      console.error("Gerador de trilhas:", falha.motivo);
      return erro(
        falha.motivo === "ocupada"
          ? "A IA está ocupada. Tente novamente em instantes."
          : "Não foi possível montar a trilha agora. Tente novamente em alguns minutos.",
      );
    }
    // A mensagem pode conter dados enviados: registra só o tipo do erro
    console.error("Falha no gerador de trilhas:", falha instanceof Error ? falha.name : "desconhecida");
    return erro("Não foi possível montar a trilha agora. Tente novamente em alguns minutos.");
  }
}
