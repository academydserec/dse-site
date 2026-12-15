"use server";

import { headers } from "next/headers";
import { getDb } from "@/db";
import { conferirSolucao } from "@/lib/altcha";
import { lerSegredoAltcha } from "@/lib/env";
import { mensagemDeDominio } from "@/lib/dominio-de-email";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";
import { RECURSOS } from "@/lib/recursos";
import { gravarProposta } from "@/lib/spotlight/gravar";
import { type Erros, validarProposta } from "@/lib/spotlight/validacao";

export type Estado =
  | { situacao: "inicial" }
  | { situacao: "enviada" }
  | { situacao: "erro"; mensagem: string; erros?: Erros };

const erro = (mensagem: string, erros?: Erros): Estado => ({ situacao: "erro", mensagem, erros });

export async function enviarProposta(_anterior: Estado, dados: FormData): Promise<Estado> {
  if (!RECURSOS.spotlight) return erro("O Spotlight não está disponível no momento.");

  const validacao = validarProposta(dados);
  if (!validacao.ok) return erro("Revise os campos destacados.", validacao.erros);

  // O formato pode estar certo e o domínio não existir (ex.: maria@ifos.com): avisa antes do envio
  const problemaNoEmail = await mensagemDeDominio(validacao.proposta.email);
  if (problemaNoEmail) return erro("Revise os campos destacados.", { email: problemaNoEmail });

  try {
    const db = getDb();
    if (!(await conferirSolucao(db, lerSegredoAltcha(), dados.get("altcha")))) {
      return erro("Confirme a verificação anti-spam e envie novamente.");
    }
    const ip = ipDoCliente(await headers());
    const dentroDoLimite = await permitirAcesso(db, {
      escopo: "spotlight",
      chave: ip,
      maximo: 5,
      janelaMs: 60 * 60 * 1000,
    });
    if (!dentroDoLimite) {
      return erro("Recebemos muitos envios deste endereço. Tente novamente em uma hora.");
    }
    await gravarProposta(db, validacao.proposta);
  } catch (falha) {
    // A mensagem do Drizzle inclui os dados enviados: registra só a causa
    const causa = falha instanceof Error ? (falha.cause ?? falha) : falha;
    console.error(
      "Falha ao gravar proposta:",
      causa instanceof Error ? ((causa as { code?: string }).code ?? causa.name) : "desconhecida",
    );
    return erro("Não foi possível enviar agora. Tente novamente em alguns minutos.");
  }
  return { situacao: "enviada" };
}
