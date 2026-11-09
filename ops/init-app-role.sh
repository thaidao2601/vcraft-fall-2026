#!/bin/sh
set -eu
# Only executed by PostgreSQL while initializing an empty production volume.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set=app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE vcraft_app LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE vcraft TO vcraft_app;
GRANT USAGE ON SCHEMA public TO vcraft_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vcraft_owner IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO vcraft_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vcraft_owner IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO vcraft_app;
SQL
