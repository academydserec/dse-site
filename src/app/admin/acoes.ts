"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { administradorAtual } from "@/lib/admin/atual";
import { atualizarStatus, ehFonte, ehStatus } from "@/lib/admin/registros";
import { RECURSOS } from "@/lib/recursos";

/** Muda o status de um registro. Confere de novo se a pessoa é administradora (a tela sozinha não basta). */
export async function mudarStatus(dados: FormData) {
  const fonte = dados.get("fonte");
  const id = dados.get("id");
  const status = dados.get("status");
  if (!RECURSOS.admin || !(await administradorAtual())) return;
  if (!ehFonte(fonte) || typeof id !== "string" || !ehStatus(status)) return;
  await atualizarStatus(getDb(), fonte, id, status);
  revalidatePath("/admin", "layout");
}
