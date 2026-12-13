ALTER TYPE "public"."finalidade_consentimento" ADD VALUE 'acesso_ao_texto' BEFORE 'novidades_por_email';--> statement-breakpoint
ALTER TYPE "public"."origem_consentimento" ADD VALUE 'call4papers';--> statement-breakpoint
CREATE TABLE "submissao_call4papers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chamada" text NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"linkedin_url" text,
	"texto" text,
	"texto_url" text,
	"maior_de_idade" boolean NOT NULL,
	"status" "status_proposta" DEFAULT 'enviada' NOT NULL,
	"consentimento_dados_id" uuid NOT NULL,
	"consentimento_texto_id" uuid NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissao_texto_ou_link" CHECK (("submissao_call4papers"."texto" is null) <> ("submissao_call4papers"."texto_url" is null)),
	CONSTRAINT "submissao_texto_tamanho" CHECK ("submissao_call4papers"."texto" is null or char_length("submissao_call4papers"."texto") between 1 and 20000),
	CONSTRAINT "submissao_link_https" CHECK ("submissao_call4papers"."texto_url" is null or "submissao_call4papers"."texto_url" like 'https://%'),
	CONSTRAINT "submissao_email_minusculo" CHECK ("submissao_call4papers"."email" = lower("submissao_call4papers"."email"))
);
--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD CONSTRAINT "submissao_call4papers_consentimento_dados_id_consentimento_id_fk" FOREIGN KEY ("consentimento_dados_id") REFERENCES "public"."consentimento"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD CONSTRAINT "submissao_call4papers_consentimento_texto_id_consentimento_id_fk" FOREIGN KEY ("consentimento_texto_id") REFERENCES "public"."consentimento"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "submissao_chamada_status_idx" ON "submissao_call4papers" USING btree ("chamada","status");