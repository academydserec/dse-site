import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FormularioLogin } from "@/components/admin/formulario-login";
import { Cartao } from "@/components/cartao";
import { usuarioAtual } from "@/lib/admin/acesso";
import { RECURSOS } from "@/lib/recursos";

async function JaEntrou() {
  if (await usuarioAtual()) redirect("/admin");
  return null;
}

export default function Entrar() {
  if (!RECURSOS.admin) notFound();
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-5 py-12">
      <div className="fundo-marca flex justify-center rounded-cartao p-6">
        <Image
          className="h-auto w-52"
          src="/brand/dse-logo.png"
          unoptimized
          alt="DSE"
          width={1642}
          height={271}
        />
      </div>
      <Cartao>
        <h1 className="text-2xl font-bold">Administração</h1>
        <p className="text-texto-secundario">Área restrita da equipe da DSE.</p>
        <Suspense>
          <JaEntrou />
        </Suspense>
        <FormularioLogin />
      </Cartao>
    </main>
  );
}
