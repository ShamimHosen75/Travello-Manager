#!/usr/bin/env bash
# Run the tenant, branch and accounting checks against a real Neon branch that
# already has neon/migrations applied. Each check runs in its own transaction
# that is rolled back, so the branch keeps no test data or helper functions.
#
# Usage: set the standard libpq variables (PGHOST, PGUSER, PGDATABASE, ...) or
# PGSERVICE for the branch owner, then run tests/neon-db/run-neon.sh.
# The first statement loads pg_session_jwt before any claims are set: if the
# first call happens inside a SECURITY DEFINER function, the extension cannot
# define its settings there and that call sees no user.
# Never put the password on the command line; use ~/.pgpass or PGPASSFILE.
# Run it on a dev branch only, never on production.
set -euo pipefail
cd "$(dirname "$0")/../.."

status=0
for t in tenant_isolation branch_isolation accounting; do
  actual="$( { printf '%s\n' '\o /dev/null' 'select auth.session();' '\o' 'begin;' 'grant app_webhook to current_user with set true, inherit false;'; cat tests/neon-db/_setup.sql "tests/neon-db/$t.sql"; echo; echo 'rollback;'; } \
    | psql -q -X 2>&1 | sed -E "s/^psql:[^ ]+ (NOTICE|ERROR): +/\1: /; s/^(NOTICE|ERROR): +/\1: /" | grep -v '^$' || true)"
  if diff -u "tests/neon-db/$t.expected" <(echo "$actual"); then
    echo "$t: passed"
  else
    echo "$t: FAILED (see diff above)" >&2
    status=1
  fi
done
exit $status
