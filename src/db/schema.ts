import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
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
  "perfil_academy",
  "publicar_no_forum",
]);
export const origemConsentimento = pgEnum("origem_consentimento", [
  "spotlight",
  "formulario_site",
  "newsletter",
  "even3",
  "call4papers",
  "academy",
  "forum",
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
);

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
);

// Desafios anti-spam (ALTCHA) já usados: cada um vale uma única vez
export const desafioAltchaUsado = pgTable(
  "desafio_altcha_usado",
  {
    assinatura: text("assinatura").primaryKey(),
    expiraEm: instante("expira_em").notNull(),
  },
  (t) => [index("desafio_altcha_expira_idx").on(t.expiraEm)],
);

// Perfil da Academy: entra só com a conta Google. Guardamos o mínimo (identificador do Google,
// e-mail e nome) e a prova do aceite do aviso de privacidade.
export const usuario = pgTable(
  "usuario",
  {
    id: id(),
    googleSub: text("google_sub").notNull().unique(),
    email: text("email").notNull(),
    nome: text("nome").notNull(),
    // Perfil profissional, preenchido pela própria pessoa: base do "match" com as vagas salvas
    nivel: text("nivel"),
    stacks: text("stacks").array().notNull().default(sql`'{}'::text[]`),
    consentimentoId: uuid("consentimento_id").references(() => consentimento.id),
    criadoEm: criadoEm(),
    ultimoAcessoEm: instante("ultimo_acesso_em"),
  },
  (t) => [
    index("usuario_email_idx").on(t.email),
    check("usuario_email_minusculo", sql`${t.email} = lower(${t.email})`),
  ],
).enableRLS();

// Só o resumo do que a pessoa tem aberto no navegador; o token em si nunca é guardado
export const sessaoUsuario = pgTable(
  "sessao_usuario",
  {
    id: id(),
    tokenHash: text("token_hash").notNull().unique(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    expiraEm: instante("expira_em").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("sessao_usuario_usuario_idx").on(t.usuarioId)],
).enableRLS();

// Vaga salva: guarda uma cópia do que foi exibido, porque a vaga some da Gupy quando expira
export const vagaSalva = pgTable(
  "vaga_salva",
  {
    id: id(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    vagaId: integer("vaga_id").notNull(),
    titulo: text("titulo").notNull(),
    empresa: text("empresa").notNull(),
    local: text("local").notNull(),
    nivel: text("nivel").notNull(),
    stack: text("stack").array().notNull().default(sql`'{}'::text[]`),
    url: text("url").notNull(),
    salvaEm: instante("salva_em").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("vaga_salva_unica").on(t.usuarioId, t.vagaId),
    check("vaga_salva_url_https", sql`${t.url} like 'https://%'`),
  ],
).enableRLS();

export const trilhaSalva = pgTable(
  "trilha_salva",
  {
    id: id(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    // Vaga que inspirou a trilha, quando houver
    vagaId: integer("vaga_id"),
    area: text("area").notNull(),
    titulo: text("titulo").notNull(),
    conteudo: jsonb("conteudo").notNull(),
    criadaEm: instante("criada_em").notNull().defaultNow(),
  },
  (t) => [index("trilha_salva_usuario_idx").on(t.usuarioId, t.criadaEm)],
).enableRLS();

// Fórum. Ler é aberto; escrever exige login e o aceite das regras. Quando a conta é excluída, o texto da
// pessoa é apagado e o autor fica vazio, para a conversa dos outros não sumir junto.
export const forumTopico = pgTable(
  "forum_topico",
  {
    id: id(),
    categoria: text("categoria").notNull(),
    titulo: text("titulo").notNull(),
    corpo: text("corpo").notNull(),
    autorId: uuid("autor_id").references(() => usuario.id, { onDelete: "set null" }),
    respostas: integer("respostas").notNull().default(0),
    oculto: boolean("oculto").notNull().default(false),
    trancado: boolean("trancado").notNull().default(false),
    criadoEm: criadoEm(),
    atividadeEm: instante("atividade_em").notNull().defaultNow(),
  },
  (t) => [index("forum_topico_lista_idx").on(t.oculto, t.categoria, t.atividadeEm), index("forum_topico_autor_idx").on(t.autorId)],
).enableRLS();

export const forumResposta = pgTable(
  "forum_resposta",
  {
    id: id(),
    topicoId: uuid("topico_id")
      .notNull()
      .references(() => forumTopico.id, { onDelete: "cascade" }),
    autorId: uuid("autor_id").references(() => usuario.id, { onDelete: "set null" }),
    corpo: text("corpo").notNull(),
    oculto: boolean("oculto").notNull().default(false),
    criadoEm: criadoEm(),
  },
  (t) => [index("forum_resposta_topico_idx").on(t.topicoId, t.criadoEm), index("forum_resposta_autor_idx").on(t.autorId)],
).enableRLS();

// Denúncia de um tópico (sem respostaId) ou de uma resposta
export const forumDenuncia = pgTable(
  "forum_denuncia",
  {
    id: id(),
    topicoId: uuid("topico_id")
      .notNull()
      .references(() => forumTopico.id, { onDelete: "cascade" }),
    respostaId: uuid("resposta_id").references(() => forumResposta.id, { onDelete: "cascade" }),
    denuncianteId: uuid("denunciante_id")
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    motivo: text("motivo").notNull(),
    criadoEm: criadoEm(),
    resolvidaEm: instante("resolvida_em"),
  },
  (t) => [
    // Cada pessoa denuncia cada mensagem uma vez
    uniqueIndex("forum_denuncia_topico_unica").on(t.denuncianteId, t.topicoId).where(sql`${t.respostaId} is null`),
    uniqueIndex("forum_denuncia_resposta_unica").on(t.denuncianteId, t.respostaId).where(sql`${t.respostaId} is not null`),
    index("forum_denuncia_aberta_idx").on(t.resolvidaEm, t.criadoEm),
  ],
).enableRLS();

// Quem a moderação impediu de escrever. Pelo identificador do Google, para valer mesmo se a conta for recriada.
export const forumBloqueio = pgTable("forum_bloqueio", {
  googleSub: text("google_sub").primaryKey(),
  criadoEm: criadoEm(),
}).enableRLS();
