-- Roda uma única vez, quando o volume do banco é criado.
-- Cria o usuário da aplicação com o mínimo de privilégios.
\getenv app_password APP_DB_PASSWORD

-- BYPASSRLS: a aplicação é confiável; o RLS existe para os demais papéis (ex.: API pública do Supabase)
CREATE ROLE dse_app LOGIN PASSWORD :'app_password' BYPASSRLS;
GRANT USAGE ON SCHEMA public TO dse_app;

-- Vale para as tabelas que o administrador criar depois (migrações)
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO dse_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO dse_app;
