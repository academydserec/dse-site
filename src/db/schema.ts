import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// A tabela de usuários entra junto com a autenticação (Better Auth),
// para seguir o formato exigido pela biblioteca.

const id = () => uuid("id").primaryKey().defaultRandom();
const instante = (nome: string) => timestamp(nome, { withTimezone: true });
const criadoEm = () => instante("criado_em").notNull().defaultNow();

export const tipoParceiro = pgEnum("tipo_parceiro", ["comunidade", "empresa"]);
export const modalidade = pgEnum("modalidade", ["presencial", "remoto", "hibrido"]);
export const senioridade = pgEnum("senioridade", [
  "estagio",
  "junior",
  "pleno",
  "senior",
  "especialista",
]);
export const statusVaga = pgEnum("status_vaga", [
  "pendente",
  "publicada",
  "denunciada",
  "encerrada",
]);
export const nivelPalestrante = pgEnum("nivel_palestrante", ["iniciante", "pleno", "senior"]);
export const tipoProposta = pgEnum("tipo_proposta", ["palestrar", "sugerir_tema"]);
export const areaProposta = pgEnum("area_proposta", [
  "engenharia_de_dados",
  "analise_de_dados",
  "ciencia_de_dados",
  "ia",
  "carreira",
]);
export const formatoProposta = pgEnum("formato_proposta", ["palestra", "workshop", "painel"]);
export const statusProposta = pgEnum("status_proposta", [
  "enviada",
  "em_analise",
  "aprovada",
  "recusada",
]);
export const finalidadeConsentimento = pgEnum("finalidade_consentimento", [
  "avaliar_proposta",
  "novidades_por_email",
]);
export const origemConsentimento = pgEnum("origem_consentimento", [
  "spotlight",
  "formulario_site",
  "newsletter",
  "even3",
]);

export const parceiro = pgTable("parceiro", {
  id: id(),
  nome: text("nome").notNull().unique(),
  tipo: tipoParceiro("tipo").notNull(),
  instagramUrl: text("instagram_url"),
  siteUrl: text("site_url"),
  logoCaminho: text("logo_caminho"),
  logoAutorizada: boolean("logo_autorizada").notNull().default(false),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: criadoEm(),
});

export const evento = pgTable(
  "evento",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    titulo: text("titulo").notNull(),
    descricao: text("descricao"),
    inicioEm: instante("inicio_em").notNull(),
    fimEm: instante("fim_em"),
    modalidade: modalidade("modalidade").notNull(),
    local: text("local"),
    inscricaoUrl: text("inscricao_url"),
    fotosUrl: text("fotos_url"),
    publicado: boolean("publicado").notNull().default(false),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("evento_inicio_idx").on(t.inicioEm),
    check("evento_periodo_valido", sql`${t.fimEm} is null or ${t.fimEm} >= ${t.inicioEm}`),
  ],
);

export const vaga = pgTable(
  "vaga",
  {
    id: id(),
    titulo: text("titulo").notNull(),
    empresa: text("empresa").notNull(),
    descricao: text("descricao").notNull(),
    senioridade: senioridade("senioridade").notNull(),
    modalidade: modalidade("modalidade").notNull(),
    link: text("link").notNull(),
    status: statusVaga("status").notNull().default("pendente"),
    expiraEm: instante("expira_em"),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("vaga_status_idx").on(t.status),
    check("vaga_link_https", sql`${t.link} like 'https://%'`),
  ],
);

export const consentimento = pgTable(
  "consentimento",
  {
    id: id(),
    email: text("email").notNull(),
    finalidade: finalidadeConsentimento("finalidade").notNull(),
    origem: origemConsentimento("origem").notNull(),
    // Versão do aviso de privacidade que a pessoa aceitou
    versaoDoTexto: text("versao_do_texto").notNull(),
    concedidoEm: instante("concedido_em").notNull().defaultNow(),
    revogadoEm: instante("revogado_em"),
  },
  (t) => [
    // No máximo um consentimento ativo por e-mail e finalidade
    uniqueIndex("consentimento_ativo_unico")
      .on(t.email, t.finalidade)
      .where(sql`${t.revogadoEm} is null`),
    check("consentimento_email_minusculo", sql`${t.email} = lower(${t.email})`),
    check(
      "consentimento_periodo_valido",
      sql`${t.revogadoEm} is null or ${t.revogadoEm} >= ${t.concedidoEm}`,
    ),
  ],
);

export const propostaPalestra = pgTable(
  "proposta_palestra",
  {
    id: id(),
    nome: text("nome").notNull(),
    email: text("email").notNull(),
    linkedinUrl: text("linkedin_url"),
    cidadeUf: text("cidade_uf"),
    maiorDeIdade: boolean("maior_de_idade").notNull(),
    nivel: nivelPalestrante("nivel").notNull(),
    tipo: tipoProposta("tipo").notNull(),
    area: areaProposta("area").notNull(),
    formato: formatoProposta("formato"),
    disponibilidade: text("disponibilidade"),
    titulo: text("titulo").notNull(),
    resumo: text("resumo").notNull(),
    status: statusProposta("status").notNull().default("enviada"),
    consentimentoId: uuid("consentimento_id")
      .notNull()
      .references(() => consentimento.id),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("proposta_status_idx").on(t.status),
    check("proposta_titulo_tamanho", sql`char_length(${t.titulo}) between 1 and 160`),
    check("proposta_resumo_tamanho", sql`char_length(${t.resumo}) between 1 and 4000`),
  ],
);
