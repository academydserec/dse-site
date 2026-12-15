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
  "acesso_ao_texto",
  "novidades_por_email",
]);
export const origemConsentimento = pgEnum("origem_consentimento", [
  "spotlight",
  "formulario_site",
  "newsletter",
  "even3",
  "call4papers",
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
}).enableRLS();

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
).enableRLS();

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
).enableRLS();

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
).enableRLS();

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
).enableRLS();

// Submissões da Call4Papers: o texto vem por extenso OU como link para um documento
export const submissaoCall4papers = pgTable(
  "submissao_call4papers",
  {
    id: id(),
    chamada: text("chamada").notNull(),
    nome: text("nome").notNull(),
    email: text("email").notNull(),
    telefone: text("telefone"),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    titulo: text("titulo").notNull(),
    // Resumo escrito no formulário (a coluna manteve o nome original); nulo quando veio um link
    texto: text("texto"),
    textoUrl: text("texto_url"),
    maiorDeIdade: boolean("maior_de_idade").notNull(),
    status: statusProposta("status").notNull().default("enviada"),
    // Quem mudou o status por último e quando (nulo enquanto ninguém mexeu)
    statusAtualizadoEm: instante("status_atualizado_em"),
    statusAtualizadoPor: uuid("status_atualizado_por").references(() => adminUsuario.id, {
      onDelete: "set null",
    }),
    // Autorização para guardar os dados pessoais e para acessar o texto
    consentimentoDadosId: uuid("consentimento_dados_id")
      .notNull()
      .references(() => consentimento.id),
    consentimentoTextoId: uuid("consentimento_texto_id")
      .notNull()
      .references(() => consentimento.id),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("submissao_chamada_status_idx").on(t.chamada, t.status),
    check("submissao_titulo_tamanho", sql`char_length(${t.titulo}) between 1 and 160`),
    check("submissao_texto_ou_link", sql`(${t.texto} is null) <> (${t.textoUrl} is null)`),
    check("submissao_texto_tamanho", sql`${t.texto} is null or char_length(${t.texto}) between 1 and 20000`),
    check("submissao_link_https", sql`${t.textoUrl} is null or ${t.textoUrl} like 'https://%'`),
    check("submissao_email_minusculo", sql`${t.email} = lower(${t.email})`),
  ],
).enableRLS();

// Limite de requisições por escopo e endereço. Fica no banco para valer entre as
// várias instâncias do site (na Vercel, cada requisição pode cair em uma diferente).
export const limiteAcesso = pgTable(
  "limite_acesso",
  {
    id: id(),
    escopo: text("escopo").notNull(),
    chave: text("chave").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [
    index("limite_acesso_chave_idx").on(t.escopo, t.chave, t.criadoEm),
    index("limite_acesso_criado_idx").on(t.criadoEm),
  ],
).enableRLS();

// Desafios anti-spam (ALTCHA) já usados: cada um vale uma única vez
export const desafioAltchaUsado = pgTable(
  "desafio_altcha_usado",
  {
    assinatura: text("assinatura").primaryKey(),
    expiraEm: instante("expira_em").notNull(),
  },
  (t) => [index("desafio_altcha_expira_idx").on(t.expiraEm)],
).enableRLS();

// Administradores do site. Não há cadastro público: o primeiro é criado por script (npm run admin:criar)
export const adminUsuario = pgTable(
  "admin_usuario",
  {
    id: id(),
    email: text("email").notNull().unique(),
    nome: text("nome"),
    // scrypt$N$r$p$sal$hash: nunca a senha
    senhaHash: text("senha_hash").notNull(),
    ativo: boolean("ativo").notNull().default(true),
    ultimoAcessoEm: instante("ultimo_acesso_em"),
    criadoEm: criadoEm(),
  },
  (t) => [check("admin_email_minusculo", sql`${t.email} = lower(${t.email})`)],
).enableRLS();

// Sessões de login. Guarda só o hash do token; o token em si fica no cookie da pessoa.
export const adminSessao = pgTable(
  "admin_sessao",
  {
    id: id(),
    tokenHash: text("token_hash").notNull().unique(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => adminUsuario.id, { onDelete: "cascade" }),
    expiraEm: instante("expira_em").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("admin_sessao_expira_idx").on(t.expiraEm)],
).enableRLS();
