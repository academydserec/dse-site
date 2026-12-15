ALTER TYPE "public"."finalidade_consentimento" ADD VALUE 'perfil_academy';--> statement-breakpoint
ALTER TYPE "public"."origem_consentimento" ADD VALUE 'academy';--> statement-breakpoint
CREATE TABLE "sessao_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"usuario_id" uuid NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessao_usuario_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "sessao_usuario" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "trilha_salva" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"vaga_id" integer,
	"area" text NOT NULL,
	"titulo" text NOT NULL,
	"conteudo" jsonb NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trilha_salva" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"google_sub" text NOT NULL,
	"email" text NOT NULL,
	"nome" text NOT NULL,
	"nivel" text,
	"stacks" text[] DEFAULT '{}'::text[] NOT NULL,
	"consentimento_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"ultimo_acesso_em" timestamp with time zone,
	CONSTRAINT "usuario_google_sub_unique" UNIQUE("google_sub"),
	CONSTRAINT "usuario_email_minusculo" CHECK ("usuario"."email" = lower("usuario"."email"))
);
--> statement-breakpoint
ALTER TABLE "usuario" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "vaga_salva" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"vaga_id" integer NOT NULL,
	"titulo" text NOT NULL,
	"empresa" text NOT NULL,
	"local" text NOT NULL,
	"nivel" text NOT NULL,
	"stack" text[] DEFAULT '{}'::text[] NOT NULL,
	"url" text NOT NULL,
	"salva_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vaga_salva_url_https" CHECK ("vaga_salva"."url" like 'https://%')
);
--> statement-breakpoint
ALTER TABLE "vaga_salva" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessao_usuario" ADD CONSTRAINT "sessao_usuario_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trilha_salva" ADD CONSTRAINT "trilha_salva_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_consentimento_id_consentimento_id_fk" FOREIGN KEY ("consentimento_id") REFERENCES "public"."consentimento"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vaga_salva" ADD CONSTRAINT "vaga_salva_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sessao_usuario_usuario_idx" ON "sessao_usuario" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "trilha_salva_usuario_idx" ON "trilha_salva" USING btree ("usuario_id","criada_em");--> statement-breakpoint
CREATE INDEX "usuario_email_idx" ON "usuario" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "vaga_salva_unica" ON "vaga_salva" USING btree ("usuario_id","vaga_id");