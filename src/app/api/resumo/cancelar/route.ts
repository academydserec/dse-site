import { type NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { lerSegredoAltcha } from "@/lib/env";
import { cancelar } from "@/lib/resumo/banco";
import { lerToken } from "@/lib/resumo/regras";

async function cancelarPeloToken(token: string | null) {
  const email = token ? lerToken(token, lerSegredoAltcha()) : null;
  if (!email) return false;
  await cancelar(getDb(), email);
  return true;
}

/** Cancelar com um clique pelo link do e-mail (a ação é segura de repetir). */
export async function GET(requisicao: NextRequest) {
  const ok = await cancelarPeloToken(requisicao.nextUrl.searchParams.get("t")).catch(() => false);
  return NextResponse.redirect(new URL(ok ? "/resumo/cancelado" : "/resumo/cancelado?erro=1", requisicao.nextUrl.origin), 303);
}

/** O mesmo, para o cancelamento com um clique que os programas de e-mail fazem por POST. */
export async function POST(requisicao: NextRequest) {
  const ok = await cancelarPeloToken(requisicao.nextUrl.searchParams.get("t")).catch(() => false);
  return new Response(null, { status: ok ? 200 : 400 });
}
