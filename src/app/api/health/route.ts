import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";

const semCache = { "Cache-Control": "no-store" };

/** Usado pelo monitoramento: responde 503 se o banco estiver indisponível. */
export async function GET() {
  await connection(); // executa a cada requisição, nunca no build
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok" }, { headers: semCache });
  } catch (erro) {
    console.error("Health check falhou:", erro instanceof Error ? erro.message : erro);
    return Response.json({ status: "indisponivel" }, { status: 503, headers: semCache });
  }
}
