CREATE TYPE "public"."area_proposta" AS ENUM('engenharia_de_dados', 'analise_de_dados', 'ciencia_de_dados', 'ia', 'carreira');--> statement-breakpoint
CREATE TYPE "public"."finalidade_consentimento" AS ENUM('avaliar_proposta', 'novidades_por_email');--> statement-breakpoint
CREATE TYPE "public"."formato_proposta" AS ENUM('palestra', 'workshop', 'painel');--> statement-breakpoint
CREATE TYPE "public"."modalidade" AS ENUM('presencial', 'remoto', 'hibrido');--> statement-breakpoint
CREATE TYPE "public"."nivel_palestrante" AS ENUM('iniciante', 'pleno', 'senior');--> statement-breakpoint
CREATE TYPE "public"."origem_consentimento" AS ENUM('spotlight', 'formulario_site', 'newsletter', 'even3');--> statement-breakpoint
CREATE TYPE "public"."senioridade" AS ENUM('estagio', 'junior', 'pleno', 'senior', 'especialista');--> statement-breakpoint
CREATE TYPE "public"."status_proposta" AS ENUM('enviada', 'em_analise', 'aprovada', 'recusada');--> statement-breakpoint
CREATE TYPE "public"."status_vaga" AS ENUM('pendente', 'publicada', 'denunciada', 'encerrada');--> statement-breakpoint
CREATE TYPE "public"."tipo_parceiro" AS ENUM('comunidade', 'empresa');--> statement-breakpoint
CREATE TYPE "public"."tipo_proposta" AS ENUM('palestrar', 'sugerir_tema');--> statement-breakpoint
CREATE TABLE "consentimento" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"finalidade" "finalidade_consentimento" NOT NULL,
	"origem" "origem_consentimento" NOT NULL,
	"versao_do_texto" text NOT NULL,
	"concedido_em" timestamp with time zone DEFAULT now() NOT NULL,
	"revogado_em" timestamp with time zone,
	CONSTRAINT "consentimento_email_minusculo" CHECK ("consentimento"."email" = lower("consentimento"."email")),
	CONSTRAINT "consentimento_periodo_valido" CHECK ("consentimento"."revogado_em" is null or "consentimento"."revogado_em" >= "consentimento"."concedido_em")
);
--> statement-breakpoint
CREATE TABLE "evento" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"titulo" text NOT NULL,
	"descricao" text,
	"inicio_em" timestamp with time zone NOT NULL,
	"fim_em" timestamp with time zone,
	"modalidade" "modalidade" NOT NULL,
	"local" text,
	"inscricao_url" text,
	"fotos_url" text,
	"publicado" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evento_slug_unique" UNIQUE("slug"),
	CONSTRAINT "evento_periodo_valido" CHECK ("evento"."fim_em" is null or "evento"."fim_em" >= "evento"."inicio_em")
);
--> statement-breakpoint
CREATE TABLE "parceiro" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"tipo" "tipo_parceiro" NOT NULL,
	"instagram_url" text,
	"site_url" text,
	"logo_caminho" text,
	"logo_autorizada" boolean DEFAULT false NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parceiro_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "proposta_palestra" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"linkedin_url" text,
	"cidade_uf" text,
	"maior_de_idade" boolean NOT NULL,
	"nivel" "nivel_palestrante" NOT NULL,
	"tipo" "tipo_proposta" NOT NULL,
	"area" "area_proposta" NOT NULL,
	"formato" "formato_proposta",
	"disponibilidade" text,
	"titulo" text NOT NULL,
	"resumo" text NOT NULL,
	"status" "status_proposta" DEFAULT 'enviada' NOT NULL,
	"consentimento_id" uuid NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proposta_titulo_tamanho" CHECK (char_length("proposta_palestra"."titulo") between 1 and 160),
	CONSTRAINT "proposta_resumo_tamanho" CHECK (char_length("proposta_palestra"."resumo") between 1 and 4000)
);
--> statement-breakpoint
CREATE TABLE "vaga" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"titulo" text NOT NULL,
	"empresa" text NOT NULL,
	"descricao" text NOT NULL,
	"senioridade" "senioridade" NOT NULL,
	"modalidade" "modalidade" NOT NULL,
	"link" text NOT NULL,
	"status" "status_vaga" DEFAULT 'pendente' NOT NULL,
	"expira_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vaga_link_https" CHECK ("vaga"."link" like 'https://%')
);
--> statement-breakpoint
ALTER TABLE "proposta_palestra" ADD CONSTRAINT "proposta_palestra_consentimento_id_consentimento_id_fk" FOREIGN KEY ("consentimento_id") REFERENCES "public"."consentimento"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "consentimento_ativo_unico" ON "consentimento" USING btree ("email","finalidade") WHERE "consentimento"."revogado_em" is null;--> statement-breakpoint
CREATE INDEX "evento_inicio_idx" ON "evento" USING btree ("inicio_em");--> statement-breakpoint
CREATE INDEX "proposta_status_idx" ON "proposta_palestra" USING btree ("status");--> statement-breakpoint
CREATE INDEX "vaga_status_idx" ON "vaga" USING btree ("status");