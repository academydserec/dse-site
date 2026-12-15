"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { exigirAdmin } from "@/lib/admin/acesso";
import { atualizarStatus, STATUS } from "@/lib/admin/submissoes";

const esquema = z.object({ id: z.uuid(), status: z.enum(STATUS) });

export async function mudarStatus(dados: FormData) {
  // Toda ação confere o login: esconder o botão na tela não protege nada
  const usuario = await exigirAdmin();
  const campos = esquema.safeParse({ id: dados.get("id"), status: dados.get("status") });
  if (!campos.success) throw new Error("Pedido inválido.");

  const existe = await atualizarStatus(getDb(), campos.data.id, campos.data.status, usuario.id);
  if (!existe) throw new Error("Submissão não encontrada.");
  revalidatePath("/admin", "layout");
}
