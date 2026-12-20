"use server";

import { headers } from "next/headers";
import { getDb } from "@/db";
import { conferirSolucao } from "@/lib/altcha";
import { buscarChamada, CHAMADA_ATUAL, chamadaAberta } from "@/lib/chamadas";
import { gravarSubmissao } from "@/lib/call4papers/gravar";
import { type Erros, validarSubmissao } from "@/lib/call4papers/validacao";
import { lerSegredoAltcha } from "@/lib/env";
import { mensagemDeDominio } from "@/lib/dominio-de-email";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";
import { RECURSOS } from "@/lib/recursos";

export type Estado =
  | { situacao: "inicial" }
  | { situacao: "enviada" }
  | { situacao: "erro"; mensagem: string; erros?: Erros };

const erro = (mensagem: string, erros?: Erros): Estado => ({ situacao: "erro", mensagem, erros });

export async function enviarSubmissao(_anterior: Estado, dados: FormData): Promise<Estado> {
  if (!RECURSOS.call4papers) return erro("As submissões não estão abertas no momento.");
  // O servidor decide qual chamada vale e se está aberta: o formulário não escolhe
  const chamada = buscarChamada(CHAMADA_ATUAL);
  if (!chamada || !chamadaAberta(chamada)) {
    return erro("As submissões não estão abertas no momento.");
  }

  const validacao = validarSubmissao(dados);
  if (!validacao.ok) return erro("Revise os campos destacados.", validacao.erros);

  // O formato pode estar certo e o domínio não existir (ex.: maria@ifos.com): avisa antes do envio
  const problemaNoEmail = await mensagemDeDominio(validacao.submissao.email);
  if (problemaNoEmail) return erro("Revise os campos destacados.", { email: problemaNoEmail });

  try {
    const db = getDb();
    if (!(await conferirSolucao(db, lerSegredoAltcha(), dados.get("altcha")))) {
      return erro("Confirme a verificação anti-spam e envie novamente.");
    }
    const ip = ipDoCliente(await headers());
    const dentroDoLimite = await permitirAcesso(db, {
      escopo: "call4papers",
      chave: ip,
      maximo: 5,
      janelaMs: 60 * 60 * 1000,
    });
    if (!dentroDoLimite) {
      return erro("Recebemos muitos envios deste endereço. Tente novamente em uma hora.");
    }
    await gravarSubmissao(db, validacao.submissao, chamada.id);
  } catch (falha) {
    // A mensagem do Drizzle inclui os dados enviados: registra só a causa
    const causa = falha instanceof Error ? (falha.cause ?? falha) : falha;
    console.error(
      "Falha ao gravar submissão:",
      causa instanceof Error ? ((causa as { code?: string }).code ?? causa.name) : "desconhecida",
    );
    return erro("Não foi possível enviar agora. Tente novamente em alguns minutos.");
  }
  return { situacao: "enviada" };
}
