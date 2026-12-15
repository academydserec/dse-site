"use server";

import { headers } from "next/headers";
import { getDb } from "@/db";
import { conferirSolucao } from "@/lib/altcha";
import { lerSegredoAltcha } from "@/lib/env";
import { mensagemDeDominio } from "@/lib/dominio-de-email";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";
import { enviarPedido } from "@/lib/parceria/email";
import { type Erros, validarPedido } from "@/lib/parceria/validacao";

export type Estado =
  | { situacao: "inicial" }
  | { situacao: "enviada" }
  | { situacao: "erro"; mensagem: string; erros?: Erros };

const erro = (mensagem: string, erros?: Erros): Estado => ({ situacao: "erro", mensagem, erros });

export async function enviarPedidoDeParceria(_anterior: Estado, dados: FormData): Promise<Estado> {
  const validacao = validarPedido(dados);
  if (!validacao.ok) return erro("Revise os campos destacados.", validacao.erros);

  // O formato pode estar certo e o domínio não existir (ex.: maria@ifos.com): avisa antes do envio
  const problemaNoEmail = await mensagemDeDominio(validacao.pedido.email);
  if (problemaNoEmail) return erro("Revise os campos destacados.", { email: problemaNoEmail });

  try {
    const db = getDb();
    if (!(await conferirSolucao(db, lerSegredoAltcha(), dados.get("altcha")))) {
      return erro("Confirme a verificação anti-spam e envie novamente.");
    }
    const dentroDoLimite = await permitirAcesso(db, {
      escopo: "parceria",
      chave: ipDoCliente(await headers()),
      maximo: 3,
      janelaMs: 60 * 60 * 1000,
    });
    if (!dentroDoLimite) {
      return erro("Recebemos muitos envios deste endereço. Tente novamente em uma hora.");
    }
    await enviarPedido(validacao.pedido);
  } catch (falha) {
    // Mensagens de erro podem conter dados enviados: registra só o tipo do erro
    console.error("Falha ao enviar pedido de parceria:", falha instanceof Error ? falha.name : "desconhecida");
    return erro("Não foi possível enviar agora. Tente novamente em alguns minutos.");
  }
  return { situacao: "enviada" };
}
