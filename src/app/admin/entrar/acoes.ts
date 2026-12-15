"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { guardarCookie } from "@/lib/admin/acesso";
import { entrar } from "@/lib/admin/login";
import { ipDoCliente } from "@/lib/limite";
import { RECURSOS } from "@/lib/recursos";

export type EstadoDoLogin = { erro?: string };

// Limites generosos, só para não gastar tempo de CPU com textos enormes
const esquema = z.object({ email: z.string().max(254), senha: z.string().max(200) });

export async function entrarNaAdministracao(_anterior: EstadoDoLogin, dados: FormData): Promise<EstadoDoLogin> {
  if (!RECURSOS.admin) return { erro: "A administração não está disponível." };
  const campos = esquema.safeParse({ email: dados.get("email"), senha: dados.get("senha") });
  if (!campos.success || !campos.data.email || !campos.data.senha) {
    return { erro: "Informe o e-mail e a senha." };
  }

  let resultado;
  try {
    resultado = await entrar(getDb(), { ...campos.data, ip: ipDoCliente(await headers()) });
  } catch (falha) {
    console.error("Falha no login:", falha instanceof Error ? falha.name : "desconhecida");
    return { erro: "Não foi possível entrar agora. Tente novamente em alguns minutos." };
  }

  if (!resultado.ok) {
    return {
      erro:
        resultado.motivo === "limite"
          ? "Muitas tentativas. Aguarde 15 minutos e tente de novo."
          : "E-mail ou senha incorretos.",
    };
  }
  await guardarCookie(resultado.token, resultado.expiraEm);
  redirect("/admin");
}
