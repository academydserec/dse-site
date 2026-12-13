CREATE TABLE "desafio_altcha_usado" (
	"assinatura" text PRIMARY KEY NOT NULL,
	"expira_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limite_acesso" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"escopo" text NOT NULL,
	"chave" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "desafio_altcha_expira_idx" ON "desafio_altcha_usado" USING btree ("expira_em");--> statement-breakpoint
CREATE INDEX "limite_acesso_chave_idx" ON "limite_acesso" USING btree ("escopo","chave","criado_em");--> statement-breakpoint
CREATE INDEX "limite_acesso_criado_idx" ON "limite_acesso" USING btree ("criado_em");