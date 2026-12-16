ALTER TYPE "public"."finalidade_consentimento" ADD VALUE 'publicar_no_forum';--> statement-breakpoint
ALTER TYPE "public"."origem_consentimento" ADD VALUE 'forum';--> statement-breakpoint
CREATE TABLE "forum_bloqueio" (
	"google_sub" text PRIMARY KEY NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forum_bloqueio" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forum_denuncia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topico_id" uuid NOT NULL,
	"resposta_id" uuid,
	"denunciante_id" uuid NOT NULL,
	"motivo" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"resolvida_em" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "forum_denuncia" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forum_resposta" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topico_id" uuid NOT NULL,
	"autor_id" uuid,
	"corpo" text NOT NULL,
	"oculto" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forum_resposta" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forum_topico" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"categoria" text NOT NULL,
	"titulo" text NOT NULL,
	"corpo" text NOT NULL,
	"autor_id" uuid,
	"respostas" integer DEFAULT 0 NOT NULL,
	"oculto" boolean DEFAULT false NOT NULL,
	"trancado" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atividade_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forum_topico" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "forum_denuncia" ADD CONSTRAINT "forum_denuncia_topico_id_forum_topico_id_fk" FOREIGN KEY ("topico_id") REFERENCES "public"."forum_topico"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_denuncia" ADD CONSTRAINT "forum_denuncia_resposta_id_forum_resposta_id_fk" FOREIGN KEY ("resposta_id") REFERENCES "public"."forum_resposta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_denuncia" ADD CONSTRAINT "forum_denuncia_denunciante_id_usuario_id_fk" FOREIGN KEY ("denunciante_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_resposta" ADD CONSTRAINT "forum_resposta_topico_id_forum_topico_id_fk" FOREIGN KEY ("topico_id") REFERENCES "public"."forum_topico"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_resposta" ADD CONSTRAINT "forum_resposta_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_topico" ADD CONSTRAINT "forum_topico_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "forum_denuncia_topico_unica" ON "forum_denuncia" USING btree ("denunciante_id","topico_id") WHERE "forum_denuncia"."resposta_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "forum_denuncia_resposta_unica" ON "forum_denuncia" USING btree ("denunciante_id","resposta_id") WHERE "forum_denuncia"."resposta_id" is not null;--> statement-breakpoint
CREATE INDEX "forum_denuncia_aberta_idx" ON "forum_denuncia" USING btree ("resolvida_em","criado_em");--> statement-breakpoint
CREATE INDEX "forum_resposta_topico_idx" ON "forum_resposta" USING btree ("topico_id","criado_em");--> statement-breakpoint
CREATE INDEX "forum_resposta_autor_idx" ON "forum_resposta" USING btree ("autor_id");--> statement-breakpoint
CREATE INDEX "forum_topico_lista_idx" ON "forum_topico" USING btree ("oculto","categoria","atividade_em");--> statement-breakpoint
CREATE INDEX "forum_topico_autor_idx" ON "forum_topico" USING btree ("autor_id");