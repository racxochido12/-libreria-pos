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

# Concurrencia: 5 cajas intentan vender a la vez el último ejemplar.
echo "prueba     concurrencia (5 cajas, 1 ejemplar)"
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -c "insert into productos (titulo, precio_venta, stock, stock_minimo) values ('Último ejemplar', 100, 1, 0)" > /dev/null
PID=$(psql "$TEST_URL" -tAq -c "select id from productos where titulo = 'Último ejemplar'")
OK=0
for i in 1 2 3 4 5; do
  PGOPTIONS="--client-min-messages=warning" psql "$TEST_URL" -tAq -c "set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false); select pg_sleep(0.2); select registrar_venta('[{\"producto_id\": $PID, \"cantidad\": 1}]', 'efectivo');" > /tmp/venta_$i.log 2>&1 &
done
wait || true
for i in 1 2 3 4 5; do grep -q '"folio"' /tmp/venta_$i.log && OK=$((OK+1)); rm -f /tmp/venta_$i.log; done
STOCK=$(psql "$TEST_URL" -tAq -c "select stock from productos where id = $PID")
[ "$OK" = "1" ] && [ "$STOCK" = "0" ] || { echo "FALLA: ventas exitosas=$OK stock=$STOCK"; exit 1; }

echo "OK: migraciones y pruebas SQL"
