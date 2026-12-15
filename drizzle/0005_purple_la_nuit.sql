CREATE TABLE "admin_sessao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"usuario_id" uuid NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_sessao_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "admin_sessao" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "admin_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"nome" text,
	"senha_hash" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"ultimo_acesso_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_usuario_email_unique" UNIQUE("email"),
	CONSTRAINT "admin_email_minusculo" CHECK ("admin_usuario"."email" = lower("admin_usuario"."email"))
);
--> statement-breakpoint
ALTER TABLE "admin_usuario" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "consentimento" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "desafio_altcha_usado" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "evento" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "limite_acesso" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "parceiro" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "proposta_palestra" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "vaga" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD COLUMN "status_atualizado_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD COLUMN "status_atualizado_por" uuid;--> statement-breakpoint
ALTER TABLE "admin_sessao" ADD CONSTRAINT "admin_sessao_usuario_id_admin_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."admin_usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_sessao_expira_idx" ON "admin_sessao" USING btree ("expira_em");--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD CONSTRAINT "submissao_call4papers_status_atualizado_por_admin_usuario_id_fk" FOREIGN KEY ("status_atualizado_por") REFERENCES "public"."admin_usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- O papel da aplicação em desenvolvimento (dse_app) não é o dono das tabelas; sem isto o RLS o
-- bloquearia. Em produção (Supabase) a aplicação conecta como dono das tabelas, que já ignora o RLS.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dse_app') THEN
    ALTER ROLE dse_app BYPASSRLS;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Sem permissão para dar BYPASSRLS ao dse_app; rode ALTER ROLE dse_app BYPASSRLS como administrador.';
END $$;--> statement-breakpoint
-- Supabase: a API pública usa os papéis anon e authenticated. Com RLS ligado e sem políticas eles
-- já não leem nada; aqui também perdem as permissões nas tabelas (defesa em camadas).
DO $$
DECLARE
  papel text;
BEGIN
  FOREACH papel IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = papel) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', papel);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', papel);
    END IF;
  END LOOP;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Sem permissão para revogar acessos de anon/authenticated; o RLS continua protegendo.';
END $$;
