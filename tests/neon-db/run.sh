#!/usr/bin/env bash
# Apply the Neon migrations to a fresh plain PostgreSQL database (with a stub
# for what Neon's Data API / Managed Better Auth provide) and run the tenant,
# branch and accounting checks.
#
# Usage: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres tests/neon-db/run.sh
# Needs psql and a PostgreSQL 16+ server where you can create databases.
set -euo pipefail
cd "$(dirname "$0")/../.."

DB="tm_neon_test_$$"
psql -d postgres -q -v ON_ERROR_STOP=1 -c "create database $DB" >/dev/null
trap 'psql -d postgres -q -c "drop database if exists $DB" >/dev/null 2>&1 || true' EXIT

run() { psql -d "$DB" -q -1 -v ON_ERROR_STOP=1 -f "$1" >/dev/null; }

run tests/neon-db/00_neon_stub.sql
for f in neon/migrations/*.sql; do run "$f"; done
echo "Applied all Neon migrations."
psql -d "$DB" -q -v ON_ERROR_STOP=1 -f tests/neon-db/_setup.sql >/dev/null

status=0
for t in tenant_isolation branch_isolation accounting; do
  actual="$(psql -d "$DB" -q -f "tests/neon-db/$t.sql" 2>&1 | sed -E "s/^psql:[^ ]+ (NOTICE|ERROR): +/\1: /" | grep -v '^$' || true)"
  if diff -u "tests/neon-db/$t.expected" <(echo "$actual"); then
    echo "$t: passed"
  else
    echo "$t: FAILED (see diff above)" >&2
    status=1
  fi
done
exit $status
