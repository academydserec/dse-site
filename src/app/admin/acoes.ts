"use server";

import { redirect } from "next/navigation";
import { sairDaSessao } from "@/lib/admin/acesso";

export async function sair() {
  await sairDaSessao();
  redirect("/admin/entrar");
}
