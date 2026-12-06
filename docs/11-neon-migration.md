# 11. Neon migration (Stages 1 to 4)

The app now runs on **Neon**: Managed Better Auth for sign-in and the Neon Data
API (PostgREST-compatible) for data, through `@neon/neon-js`'s
Supabase-compatible client. The full plan and inventory are in the migration
report shared in the project thread. Lovable Cloud and the Supabase projects
are **not** changed by this work. Cutover (data, users, production env vars) is
a separate, approved step.

## What changed

| Area | Before (Supabase) | Now (Neon) |
|---|---|---|
| Browser client | `supabase` from `@supabase/supabase-js` | `db` from `src/integrations/neon/client.ts` (`@neon/neon-js/supabase`). `.from()` and `.rpc()` calls are unchanged |
| Sign-up / sign-in / Google | Supabase Auth, plus the Lovable OAuth broker | Neon Auth via `db.auth.*`. Lovable broker removed (`setSession` is not supported by Better Auth) |
| Password reset | none | "Forgot password?" on `/auth` and the new `/reset-password` route |
| Server functions | `requireSupabaseAuth` (`getClaims`) | `requireNeonAuth` verifies the JWT with `jose` against Neon's JWKS (EdDSA, issuer and audience = auth origin, 15-minute expiry). The user id comes only from the verified `sub` |
| CSRF | `createCsrfMiddleware` in `src/start.ts` | unchanged |
| Lead webhooks | `supabaseAdmin` (service-role key, bypasses RLS) | `webhookSql()` as a login role in `app_webhook`, which can only run `webhook_resolve_org`, `webhook_record_delivery` and `webhook_upsert_lead` |
| Schema | `supabase/migrations` + `drizzle/migrations` | `neon/migrations` (see below). The old folders are kept for the Supabase and Lovable deployments until cutover |

## Neon migrations

Apply in order, each in one transaction, as the branch owner (`neondb_owner`),
**on the dev branch first**:

```bash
export DATABASE_URL="<dev branch owner connection string, unpooled>"   # never commit
for f in neon/migrations/*.sql; do
  psql "$DATABASE_URL" -1 -v ON_ERROR_STOP=1 -f "$f"
done
```

Enable the Data API on the branch first, so that the `authenticated` and
`anonymous` roles and `pg_session_jwt` (`auth.uid()`, `auth.session()`) exist.
After applying, click **Refresh schema cache** on the Data API page.

| File | What it does |
|---|---|
| `0000_baseline.sql` | All 26 earlier migrations as one schema dump, plus the permission catalog. Neon edits: no `service_role` bypass in `has_permission`; `create_organization` reads the email from the JWT; the 5 FKs to `auth.users` now point to `profiles`; the 17 policies on PUBLIC are now `TO authenticated`; `pgcrypto` in schema `extensions` |
| `0001_branch_isolation.sql` | Branch isolation in RLS and in a write trigger that also covers the RPCs; new permission `branch.all_access` (owner and admin); report RPCs run as SECURITY INVOKER |
| `0002_least_privilege_grants.sql` | `anonymous` gets nothing; `authenticated` gets SELECT everywhere and writes only where a policy allows; financial tables stay RPC-only; internal helpers are not executable |
| `0003_webhook_role.sql` | `app_webhook` role and the three webhook functions |

### Branch rule

A member with no branch, or with `branch.all_access`, sees every branch. A
member assigned to a branch sees only that branch. Rows with no branch are
shared on clients, suppliers, leads and teams, and head-office-only on
financial and operational tables. Rows a branch user creates get their branch
automatically. Existing rows all have `branch_id = NULL`, so after migration
branch-restricted users see no head-office transactions until rows are
assigned to branches.

## Neon Console setup (per branch)

1. **Auth:** enable Managed Better Auth. Add the app origins as trusted domains
   (localhost, the Vercel preview domain and later the production domain).
   For production, set up our own Google OAuth client; Neon's shared Google
   client is for development only. On the dev branch only, turn off email
   verification so the e2e test can sign up.
2. **Data API:** enable it for `neondb`, with Neon Auth as the JWT provider.
   Set CORS to the app origins. Keep the exposed schema `public`.
3. **Webhook role:** create a login role in the Console (Roles), then run
   `GRANT app_webhook TO <that role>;` and store its connection string as
   `NEON_WEBHOOK_DATABASE_URL` in Vercel (server-only).
4. **Env vars:** `VITE_NEON_AUTH_URL` and `VITE_NEON_DATA_API_URL` (public),
   `NEON_WEBHOOK_DATABASE_URL` (secret). See `.env.example`.

## Tests

| Command | What it checks |
|---|---|
| `bun run lint`, `bun run typecheck`, `bun run build` | App checks |
| `bun run test` | Unit tests, including `verify-token.test.ts` (forged, expired, wrong issuer or audience, HS256 confusion, edited payload, bad subject or role) |
| `tests/neon-db/run.sh` | Applies `neon/migrations` to plain Postgres 16 with a Neon stub, then runs `tenant_isolation`, `branch_isolation` and `accounting` |
| `tests/db/run.sh` | The original Supabase migration checks (unchanged) |
| `E2E_BASE_URL=... node tests/e2e/auth-flow.mjs` | Sign-up, onboarding, sign-out, sign-in, wrong password and reset request against an app on a Neon dev branch |

## Still to verify on a real Neon dev branch (Stage 1 spike)

- `auth.uid()` inside SECURITY DEFINER RPCs called through the Data API.
- `auth.session() ->> 'email'` in `create_organization`.
- `onAuthStateChange` events, Google OAuth, and the session cookie on Safari.
- One query of each shape the app uses (`!inner` embeds, `.filter()`, views).

## Remaining cutover steps (need separate approval)

1. Confirm the source of truth for data (likely Lovable Cloud).
2. Rehearse on a Neon branch: data-only dump of `public`, restore with
   triggers disabled, user-id remap, then reconcile per organization (row
   counts, trial balance, invoice and bill balances, `document_sequences`).
3. Create users in Neon Auth, send set-password emails, and remap the 37
   user-reference columns from old to new ids. Fallback: claim by verified
   email.
4. Freeze writes on the source, do the final copy, switch the Vercel Production
   env vars, and smoke-test. Rollback means switching the env vars back.
5. Keep Lovable Cloud and Supabase read-only for at least 30 days, then
   decommission on separate approval.
