import { connection } from "next/server";
import { getDb } from "@/db";
import { criarDesafio } from "@/lib/altcha";
import { lerSegredoAltcha } from "@/lib/env";
import { ipDoCliente, permitirAcesso } from "@/lib/limite";

const semCache = { "Cache-Control": "no-store" };

/** Entrega o desafio anti-spam que o formulário precisa resolver. */
export async function GET(requisicao: Request) {
  await connection(); // um desafio novo por requisição, nunca no build
  try {
    const dentroDoLimite = await permitirAcesso(getDb(), {
      escopo: "desafio",
      chave: ipDoCliente(requisicao.headers),
      maximo: 60,
      janelaMs: 10 * 60 * 1000,
    });
    if (!dentroDoLimite) {
      return Response.json({ erro: "Muitas requisições." }, { status: 429, headers: semCache });
    }
    return Response.json(await criarDesafio(lerSegredoAltcha()), { headers: semCache });
  } catch (erro) {
    console.error("Falha ao criar desafio:", erro instanceof Error ? erro.name : "desconhecida");
    return Response.json({ erro: "Indisponível." }, { status: 503, headers: semCache });
  }
}
