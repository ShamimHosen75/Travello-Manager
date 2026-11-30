#!/usr/bin/env bash
# Apply every migration to a fresh database and run the RLS security checks.
#
# Usage: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres tests/db/run.sh
# Uses the standard libpq PG* environment variables. Needs psql and a
# PostgreSQL 15+ server where you can create databases, for example:
#   docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
set -euo pipefail
cd "$(dirname "$0")/../.."

DB="tm_test_$$"
psql -d postgres -q -v ON_ERROR_STOP=1 -c "create database $DB" >/dev/null
trap 'psql -d postgres -q -c "drop database if exists $DB" >/dev/null 2>&1 || true' EXIT

run() { psql -d "$DB" -q -v ON_ERROR_STOP=1 -f "$1" >/dev/null; }

run tests/db/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do run "$f"; done
# drizzle migrations are applied in journal order (file names are numbered).
for f in drizzle/migrations/*.sql; do run "$f"; done
echo "Applied all migrations."

actual="$(psql -d "$DB" -q -f tests/db/rls_test.sql 2>/dev/null | grep -v '^$' | grep -v '^|' || true)"
if diff -u tests/db/expected.txt <(echo "$actual"); then
  echo "RLS checks passed."
else
  echo "RLS checks FAILED (see diff above)." >&2
  exit 1
fi
