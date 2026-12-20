import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { excluirMeuPerfil, sair } from "@/app/(site)/conta/acoes";
import { Cartao } from "@/components/cartao";
import { FormularioDePerfil } from "@/components/conta/formulario-de-perfil";
import { ResumoSemanal } from "@/components/conta/resumo-semanal";
import { Portfolio } from "@/components/conta/portfolio";
import { TrilhasSalvas } from "@/components/conta/trilhas-salvas";
import { VagaSalva } from "@/components/conta/vaga-salva";
import { Topo } from "@/components/topo";
import { getDb } from "@/db";
import { usuarioAtual } from "@/lib/conta/atual";
import { calcularMatch } from "@/lib/conta/match";
import { projetosDoPortfolio, projetosParaVaga } from "@/lib/conta/progresso";
import { listarTrilhas, listarVagasSalvas } from "@/lib/conta/salvos";
import { estaAssinando } from "@/lib/resumo/banco";
import { RECURSOS } from "@/lib/recursos";

export const metadata: Metadata = { title: "Meu perfil", robots: { index: false } };

async function Perfil() {
  const pessoa = await usuarioAtual();
  if (!pessoa) redirect("/conta/entrar?retorno=/conta");

  const db = getDb();
  const [vagas, trilhas] = await Promise.all([listarVagasSalvas(db, pessoa.id), listarTrilhas(db, pessoa.id)]);
  const perfil = { nivel: pessoa.nivel, stacks: pessoa.stacks };
  const assinando = await estaAssinando(db, pessoa.email);
  const portfolio = projetosDoPortfolio(trilhas);
  // As vagas com melhor match aparecem primeiro
  const ordenadas = [...vagas].sort(
    (a, b) => (calcularMatch(perfil, b).percentual ?? -1) - (calcularMatch(perfil, a).percentual ?? -1),
  );

  return (
    <>
      <Cartao className="border-t-[6px] border-azul">
        <h2 className="text-2xl font-bold">Olá, {pessoa.nome}</h2>
        <p className="text-texto-secundario">{pessoa.email}</p>
        <ol className="list-decimal space-y-1 rounded-2xl bg-azul-suave p-4 pl-9 text-sm">
          <li>
            <strong>Preencha abaixo</strong> o seu nível e as ferramentas que você usa, e salve.
          </li>
          <li>
            Na <a href="/academy#vagas">lista de vagas</a>, clique em <strong>Salvar</strong> nas que interessam.
          </li>
          <li>
            Volte aqui: cada vaga salva mostra o <strong>match</strong>, o que falta aprender e o roadmap indicado.
          </li>
          <li>
            Clique em <strong>Seguir esta trilha</strong> (aqui ou nos <a href="/academy#trilhas">roadmaps</a>) e vá
            marcando as etapas que concluir.
          </li>
        </ol>
        <FormularioDePerfil nivel={pessoa.nivel} stacks={pessoa.stacks} />
      </Cartao>

      <section className="flex flex-col gap-4" aria-labelledby="salvas">
        <h2 id="salvas" className="text-[1.75rem] font-bold">
          Vagas salvas
        </h2>
        {ordenadas.length === 0 ? (
          <p className="text-texto-secundario">
            Você ainda não salvou vagas. Na página da <a href="/academy#vagas">Academy</a>, use &quot;Salvar&quot; nas vagas que
            interessam.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {ordenadas.map((v) => (
              <VagaSalva key={v.id} vaga={v} perfil={perfil} projetos={projetosParaVaga(portfolio, v.stack)} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="trilhas">
        <h2 id="trilhas" className="text-[1.75rem] font-bold">
          Trilhas que estou seguindo
        </h2>
        <TrilhasSalvas trilhas={trilhas} stacksDoPerfil={pessoa.stacks} />
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="portfolio">
        <h2 id="portfolio" className="text-[1.75rem] font-bold">
          Meu portfólio
        </h2>
        <Portfolio trilhas={trilhas} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="emails">
        <h2 id="emails" className="text-[1.75rem] font-bold">
          E-mails
        </h2>
        <ResumoSemanal ativoInicial={assinando} perfilPreenchido={Boolean(pessoa.nivel) || pessoa.stacks.length > 0} />
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-azul-suave p-6" aria-labelledby="dados">
        <h2 id="dados" className="text-xl font-bold">
          Seus dados
        </h2>
        <p className="text-sm text-texto-secundario">
          Guardamos o seu nome e e-mail do Google, o seu nível e ferramentas, as vagas que você salvou, o seu progresso
          nas trilhas e os links de repositório que registrar. Você pode excluir tudo a qualquer momento.
        </p>
        <div className="flex flex-wrap gap-4">
          <form action={sair}>
            <button type="submit" className="cursor-pointer rounded-full border border-azul px-5 py-2.5 font-semibold">
              Sair
            </button>
          </form>
          <form action={excluirMeuPerfil}>
            <button type="submit" className="cursor-pointer rounded-full border border-red-700 px-5 py-2.5 font-semibold text-red-800">
              Excluir meu perfil e meus dados
            </button>
          </form>
        </div>
      </section>
    </>
  );
}

export default function Conta() {
  if (!RECURSOS.academy) notFound();
  return (
    <>
      <Topo>
        <h1 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-[1.1]">Meu perfil</h1>
        <p className="max-w-165 text-lg text-azul-gelo">
          Suas vagas salvas, o match com o seu perfil e o seu progresso nas trilhas.
        </p>
      </Topo>
      <main className="mx-auto flex max-w-200 flex-col gap-10 px-4 pt-4 pb-16 sm:px-6">
        <Suspense fallback={<p className="text-texto-secundario">Carregando...</p>}>
          <Perfil />
        </Suspense>
      </main>
    </>
  );
}
