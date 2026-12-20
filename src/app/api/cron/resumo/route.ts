import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/db";
import { lerSegredoAltcha } from "@/lib/env";
import { lerConfigGoogle } from "@/lib/conta/google";
import { enviadorSmtp, enviarResumos } from "@/lib/resumo/enviar";
import { lerSemanal } from "@/lib/semanal/ler";

const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Chamada toda segunda pela agenda da Vercel (que envia CRON_SECRET). Ninguém mais consegue disparar. */
export async function GET(requisicao: Request) {
  const segredo = process.env.CRON_SECRET;
  const enviado = requisicao.headers.get("authorization") ?? "";
  if (!segredo || segredo.length < 16 || !igual(enviado, `Bearer ${segredo}`)) return new Response("Não autorizado", { status: 401 });

  const config = lerConfigGoogle(); // para saber o endereço público do site
  if (!config) return new Response("SITE_URL ausente", { status: 500 });
  try {
    const r = await enviarResumos(getDb(), {
      vagas: lerSemanal().vagas,
      agora: new Date(),
      siteUrl: config.siteUrl,
      segredo: lerSegredoAltcha(),
      enviar: enviadorSmtp(),
    });
    console.log("Resumo semanal:", JSON.stringify(r));
    return Response.json(r);
  } catch (falha) {
    console.error("Falha no resumo semanal:", falha instanceof Error ? falha.name : "desconhecida");
    return new Response("Falha", { status: 500 });
  }
}
