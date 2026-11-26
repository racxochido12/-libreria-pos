#!/usr/bin/env bash
# Aplica las migraciones en una base PostgreSQL vacía y corre las pruebas SQL.
# Uso: DATABASE_URL=postgres://usuario:clave@localhost:5432/postgres npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."
URL="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
DB="libreria_pos_test"
PGOPTIONS="--client-min-messages=warning" psql "$URL" -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB"
TEST_URL="${URL%/*}/$DB"
run() { PGOPTIONS="--client-min-messages=warning" psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f "$1" > /dev/null; }
run supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do echo "migración  $f"; run "$f"; done
# Se aplican dos veces para comprobar que son idempotentes.
for f in supabase/migrations/*.sql; do run "$f"; done
for f in supabase/tests/[1-9]*.sql; do echo "prueba     $f"; run "$f"; done
echo "OK: migraciones y pruebas SQL"
