ALTER TABLE "submissao_call4papers" ADD COLUMN "telefone" text;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD COLUMN "titulo" text;--> statement-breakpoint
-- Submissões anteriores não tinham título: recebem um texto padrão antes de o campo ser obrigatório
UPDATE "submissao_call4papers" SET "titulo" = 'Sem título' WHERE "titulo" IS NULL;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ALTER COLUMN "titulo" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "submissao_call4papers" ADD CONSTRAINT "submissao_titulo_tamanho" CHECK (char_length("submissao_call4papers"."titulo") between 1 and 160);