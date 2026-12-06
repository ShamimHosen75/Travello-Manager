# 10. Audit report: bugs, errors and security findings

Audit date: 30 Nov 2026, against `main` at `8efdd3f`. Method: full read of routes, `src/lib`,
integrations and webhook handlers; static scan of all 24 SQL migrations (RLS coverage,
`SECURITY DEFINER` hygiene, policy gaps); lint, type check and production build; and applying
every migration to PostgreSQL 16 to test RLS behaviour with two tenants.

The live database and the Lovable-hosted app were **not** touched.

## Summary

| #   | Finding                                                                                                                                                               | Severity      | Status                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------- |
| 1   | Direct table writes bypass accounting RPCs (price/status tampering, forged lifecycle and audit rows)                                                                  | High          | **Fixed** (migration 0002) |
| 2   | Members could probe other users' permissions via `has_permission`                                                                                                     | Low           | **Fixed** (migration 0002) |
| 3   | CI always red: 4,080 Prettier lint errors                                                                                                                             | Medium        | **Fixed**                  |
| 4   | `bun.lock` resolved 10 packages from Lovable's private npm cache; install fails outside Lovable                                                                       | Medium        | **Fixed**                  |
| 5   | Journal and search dates used the UTC date (yesterday in Dhaka before 06:00)                                                                                          | Medium        | **Fixed**                  |
| 6   | Only the dashboard redirected users without an agency to onboarding                                                                                                   | Low           | **Fixed**                  |
| 7   | No unit tests, no type check or DB checks in CI                                                                                                                       | Medium        | **Fixed** (started)        |
| 8   | Webhook leads always go to the first organization that connected the provider                                                                                         | High for SaaS | Open, design needed        |
| 9   | No staff invite flow: new staff who sign up create their own agency                                                                                                   | High          | Open, design needed        |
| 10  | No password reset / forgot password                                                                                                                                   | Medium        | Open                       |
| 11  | API keys are issued and webhooks saved, but nothing uses them                                                                                                         | Medium        | Open (hide or build)       |
| 12  | Ticket/visa RPCs check the client but not the passenger belongs to the org                                                                                            | Low           | Open                       |
| 13  | Membership picks one org with `limit(1)`; no org switcher                                                                                                             | Low           | Open                       |
| 14  | No error tracking, rate limiting or security headers                                                                                                                  | Medium        | Open                       |
| 15  | Two migration systems (`supabase/` and `drizzle/`)                                                                                                                    | Low           | Documented                 |
| 16  | `react-refresh/only-export-components` warnings (7, shadcn files)                                                                                                     | Info          | Accepted                   |
| 17  | "Create API key" always failed: `gen_random_bytes` not found (pgcrypto lives in the `extensions` schema on Supabase); found while setting up the new Supabase project | Medium        | **Fixed** (migration 0003) |

## Details

### 1. Direct writes bypassed the accounting RPCs (fixed)

Every create/update of tickets, visa applications, bookings, clients, suppliers and accounts in
the app goes through a `SECURITY DEFINER` function that checks permissions and posts the journal
entry and audit row in the same transaction. But RLS also had INSERT/UPDATE policies on those
tables, so any member could call the public REST API directly with their session and, for
example, `PATCH /rest/v1/tickets?id=eq.<id>` with a new `selling_price` or `status`. The ticket
would change with no journal entry, so the books and the sales records would disagree. The same
path allowed inserting fake `ticket_transactions`, `visa_transactions` and `audit_logs` rows
(including with another user's `user_id`), and referencing another org's client by UUID.

Fix: `drizzle/migrations/0002_restrict_direct_financial_writes.sql` drops those INSERT/UPDATE
policies. SELECT policies stay; RPCs are unaffected because they run as the table owner. The
app has no code that writes these tables directly (verified by search). `tests/db` proves the
attack worked before and is blocked after:

```text
before                                   after
direct update clients rows = 1           direct update clients rows = 0
forged audit rows = 1                    forged audit rows = 0
direct update tickets rows = 1           direct update tickets rows = 0
forged ticket txn rows = 1               forged ticket txn rows = 0
rpc create_client ok = true              rpc create_client ok = true
rpc create_ticket_quick ok = true        rpc create_ticket_quick ok = true
```

> **Deploy note:** merging adds a database migration. Depending on how Lovable syncs
> migrations it may be applied to the live database automatically, or you may need to ask
> Lovable to run it. It only removes write paths the app does not use.

### 2. `has_permission` answered for any user (fixed)

`has_permission(_user_id, _org, _code)` is callable by any signed-in user and is
`SECURITY DEFINER`, so a member could ask whether another user holds a permission in any org.
It now returns true only when `_user_id = auth.uid()` (or for the service role). All policies
and RPCs already pass `auth.uid()`.

### 3. Lint failures (fixed)

`bun run lint` failed with 4,080 `prettier/prettier` errors, so CI was red on every push.
Sources are now formatted with the existing `.prettierrc`. Lovable-generated files
(`src/integrations/**`, `src/routeTree.gen.ts`) are excluded from ESLint and Prettier because
Lovable rewrites them in its own style on every sync.

### 4. Private registry URLs in the lockfile (fixed)

Ten `bun.lock` entries (`@supabase/*`, `@lovable.dev/*`, `iceberg-js`) pointed at
`europe-west1-npm.pkg.dev/lovable-core-prod/sandbox-npm-cache`. Outside Lovable's network this
fails with 403, which breaks CI and any self-hosting. They now resolve from the public npm
registry with identical integrity hashes.

### 5. UTC dates (fixed)

`new Date().toISOString().slice(0, 10)` is the UTC date. In Asia/Dhaka (UTC+6) it is yesterday
between 00:00 and 06:00, so manual journals defaulted to the wrong date and the flight search
refused today as a departure date. Added `localDateISO()` in `src/lib/utils.ts` with tests that
pass in UTC+6 and UTC-8.

### 6. Onboarding redirect (fixed)

A signed-in user without an agency opening any page except the dashboard saw an empty shell with
failing queries. The `_authenticated` layout now redirects to `/onboarding` for all pages.

### 8. Webhook tenant routing (open)

`resolveOrgForProvider()` picks the **oldest** organization with the provider connected. With
one agency this is fine; with many it sends every agency's Meta and WhatsApp leads to the first
one, which is a data leak. Fix before onboarding a second paying agency: per-org webhook URLs
(`/api/public/meta/leads/<org_webhook_token>`) or map Meta `page_id` / WhatsApp
`phone_number_id` to an org in the `integrations.config` column and route on that. See
[07-saas-readiness.md](07-saas-readiness.md#integrations-per-tenant).

### 9. Staff invites (open)

The Users page says staff join "with your agency invite link", but no invite link exists. A new
staff member who signs up lands on onboarding and creates a separate agency. Needed: an
`org_invitations` table (email, role, token, expiry), an `accept_invitation(token)` RPC, an
invite dialog, and a sign-up path that accepts the token instead of creating an org.

### 10–14. Other open items

- **Password reset:** add "Forgot password" using `supabase.auth.resetPasswordForEmail` and a
  `/reset-password` route.
- **API keys / outgoing webhooks:** either hide the page until there is a public API and a
  delivery worker, or build them (see SaaS doc). Webhook target URLs should be validated as
  `https` and not private IPs before delivery is built, to avoid SSRF.
- **Passenger org check:** add `passenger belongs to _org` checks in `create_ticket*`,
  `create_visa_application`, `create_booking`, `create_package`.
- **Multiple orgs per user:** `fetchMembership` uses `.limit(1)` without ordering. Add an org
  switcher and store the selected org, or enforce one org per user.
- **Operations:** add Sentry (or similar), rate limits on auth and webhooks, and security headers
  (CSP, HSTS, X-Frame-Options) at the edge.

### Things that were checked and are fine

- RLS is enabled on all 42 tables; all 11 views use `security_invoker`.
- Every `SECURITY DEFINER` function sets `search_path`; all are revoked from `anon`.
- Service-role client is only imported in `*.server.ts` and loaded lazily in webhook handlers.
- Meta webhook verifies `X-Hub-Signature-256` with a timing-safe compare; WhatsApp webhook uses
  Lovable's signed-webhook verifier; both de-duplicate deliveries.
- Server functions validate input with Zod and require a valid Supabase JWT; CSRF middleware is
  registered for server functions.
- API keys are stored as SHA-256 hashes with a short prefix, never in plain text.
- The committed `.env` contains only public values (URL and publishable key).
- TypeScript strict mode passes with zero errors; production build succeeds.
