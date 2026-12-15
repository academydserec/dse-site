import { Suspense } from "react";
import { ACESSO_ANONIMO, ListaDeVagas } from "@/components/academy/lista-de-vagas";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { idsDasVagasSalvas } from "@/lib/conta/salvos";
import { CONTATO_PARCERIA } from "@/lib/conteudo";
import { lerSemanal } from "@/lib/semanal/ler";

function dia(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" }).format(new Date(iso));
}

const email = CONTATO_PARCERIA.emailsDestino[0];

/** Para quem está logada: o perfil e as vagas salvas (vem depois da página, sem atrasá-la). */
async function ListaPersonalizada() {
  const { vagas } = lerSemanal();
  const pessoa = await usuarioAtual();
  if (!pessoa) return <ListaDeVagas vagas={vagas} emailDeDenuncia={email} />;
  const salvas = await idsDasVagasSalvas(getDb(), pessoa.id).catch(() => []);
  return (
    <ListaDeVagas
      vagas={vagas}
      emailDeDenuncia={email}
      acesso={{ logado: true, perfil: { nivel: pessoa.nivel, stacks: pessoa.stacks }, salvas }}
    />
  );
}

export function SecaoDeVagas() {
  const { vagas, geradoEm } = lerSemanal();

  if (!geradoEm || vagas.length === 0) {
    return (
      <p className="rounded-3xl bg-white p-6 text-texto-secundario shadow-cartao" role="status">
        As vagas desta semana ainda estão sendo reunidas. Volte em breve.
      </p>
    );
  }
  return (
    <>
      <Suspense fallback={<ListaDeVagas vagas={vagas} emailDeDenuncia={email} acesso={ACESSO_ANONIMO} />}>
        <ListaPersonalizada />
      </Suspense>
      <p className="text-sm text-texto-secundario">
        Atualizado em {dia(geradoEm)} (a lista é renovada toda semana) · Fonte: Portal Gupy (portal.gupy.io). A
        candidatura acontece na página de origem; a DSE não participa do processo seletivo.
      </p>
    </>
  );
}
