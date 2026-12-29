#!/usr/bin/env bash
# Une todas las migraciones, en orden, en supabase/instalar_todo.sql
# para pegarlas de una sola vez en el SQL Editor de Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
{
  echo "-- Librería POS: todas las migraciones en orden, en un solo archivo."
  echo "-- Generado por scripts/combinar-migraciones.sh; no lo edite a mano."
  echo "-- Pegue todo en Supabase → SQL Editor → New query y pulse Run."
  echo "-- Se puede volver a correr: no borra datos ni duplica nada."
  for f in supabase/migrations/*.sql; do
    printf '\n\n-- =====================================================================\n'
    printf -- '-- %s\n' "$(basename "$f")"
    printf -- '-- =====================================================================\n\n'
    cat "$f"
  done
} > supabase/instalar_todo.sql
echo "supabase/instalar_todo.sql ($(wc -l < supabase/instalar_todo.sql) líneas)"
