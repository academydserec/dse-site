import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { EtiquetaDeStatus } from "@/components/admin/etiqueta-de-status";
import { Painel } from "@/components/admin/painel";
import { getDb } from "@/db";
import { exigirAdmin } from "@/lib/admin/acesso";
import { buscarSubmissao, ROTULOS_DE_STATUS, STATUS } from "@/lib/admin/submissoes";
import { RECURSOS } from "@/lib/recursos";
import { mudarStatus } from "../acoes";

export const metadata: Metadata = { title: "Submissão" };

const dataHora = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(d);

const NOMES_DAS_AUTORIZACOES: Record<string, string> = {
  avaliar_proposta: "Guardar os dados pessoais e avaliar a submissão",
  acesso_ao_texto: "Acessar o texto enviado",
  novidades_por_email: "Receber novidades por e-mail",
};

function Item({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-texto-secundario">{rotulo}</dt>
      <dd className="break-words">{children || <span className="text-texto-secundario">Não informado</span>}</dd>
    </div>
  );
}

// Links vêm de quem enviou: só https (já validado no envio), sempre em outra aba e sem repassar a origem
function LinkExterno({ url, rotulo }: { url: string | null; rotulo?: string }) {
  if (!url) return null;
  if (!url.startsWith("https://")) return <span>{url}</span>;
  return (
    <a href={url} rel="noopener noreferrer nofollow" target="_blank">
      {rotulo ?? url}
    </a>
  );
}

async function Detalhe({ parametros }: { parametros: Promise<{ id: string }> }) {
  const usuario = await exigirAdmin();
  const { id } = await parametros;
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await buscarSubmissao(getDb(), id);
  if (!s) notFound();

  return (
    <Painel usuario={usuario} titulo={s.titulo}>
      <p className="-mt-4 mb-6">
        <Link href="/admin/submissoes">← Voltar para a lista</Link>
      </p>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section aria-labelledby="trabalho" className="rounded-[2rem] bg-white p-6 shadow-cartao">
            <h2 className="mb-3 text-lg font-bold" id="trabalho">
              Trabalho
            </h2>
            {s.texto ? (
              <p className="whitespace-pre-wrap break-words">{s.texto}</p>
            ) : (
              <p>
                Documento completo: <LinkExterno url={s.textoUrl} />
                <span className="mt-1 block text-sm text-texto-secundario">
                  Abre em outra aba. Confira se o acesso está liberado antes de avaliar.
                </span>
              </p>
            )}
          </section>

          <section aria-labelledby="pessoa" className="rounded-[2rem] bg-white p-6 shadow-cartao">
            <h2 className="mb-3 text-lg font-bold" id="pessoa">
              Quem enviou
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Item rotulo="Nome">{s.nome}</Item>
              <Item rotulo="E-mail">
                <a href={`mailto:${s.email}`}>{s.email}</a>
              </Item>
              <Item rotulo="Telefone">{s.telefone}</Item>
              <Item rotulo="LinkedIn">{s.linkedinUrl && <LinkExterno url={s.linkedinUrl} />}</Item>
              <Item rotulo="GitHub">{s.githubUrl && <LinkExterno url={s.githubUrl} />}</Item>
              <Item rotulo="Maior de 18 anos">{s.maiorDeIdade ? "Sim" : "Não"}</Item>
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="situacao" className="rounded-[2rem] bg-white p-6 shadow-cartao">
            <h2 className="mb-3 text-lg font-bold" id="situacao">
              Situação
            </h2>
            <p className="mb-4">
              <EtiquetaDeStatus status={s.status} />
            </p>
            <form action={mudarStatus} className="flex flex-col gap-3" key={s.status}>
              <input name="id" type="hidden" value={s.id} />
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Mudar para
                <select
                  className="rounded-lg border border-azul-claro bg-white px-3 py-2 font-normal"
                  name="status"
                  defaultValue={s.status}
                >
                  {STATUS.map((st) => (
                    <option key={st} value={st}>
                      {ROTULOS_DE_STATUS[st]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="cursor-pointer self-start rounded-full bg-azul px-5 py-2.5 font-semibold text-white"
                type="submit"
              >
                Salvar
              </button>
            </form>
            <p className="mt-4 text-sm text-texto-secundario">
              {s.statusAtualizadoEm
                ? `Última mudança em ${dataHora(s.statusAtualizadoEm)}${s.atualizadoPor ? ` por ${s.atualizadoPor}` : ""}.`
                : "Ninguém mudou o status ainda."}
            </p>
          </section>

          <section aria-labelledby="registro" className="rounded-[2rem] bg-white p-6 shadow-cartao">
            <h2 className="mb-3 text-lg font-bold" id="registro">
              Registro
            </h2>
            <dl className="flex flex-col gap-3 text-sm">
              <Item rotulo="Recebida em">{dataHora(s.criadoEm)}</Item>
              <Item rotulo="Chamada">{s.chamada}</Item>
              {s.autorizacoes.map((a) => (
                <Item key={a.id} rotulo={`Autorização: ${NOMES_DAS_AUTORIZACOES[a.finalidade] ?? a.finalidade}`}>
                  {a.revogadoEm ? "Revogada em " + dataHora(a.revogadoEm) : "Concedida em " + dataHora(a.concedidoEm)}
                  <span className="block text-xs text-texto-secundario">Texto: {a.versaoDoTexto}</span>
                </Item>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </Painel>
  );
}

export default function Submissao({ params }: { params: Promise<{ id: string }> }) {
  if (!RECURSOS.admin) notFound();
  return (
    <Suspense fallback={<p className="p-8 text-texto-secundario">Carregando...</p>}>
      <Detalhe parametros={params} />
    </Suspense>
  );
}
