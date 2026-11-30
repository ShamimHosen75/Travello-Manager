# 9. Moving from Lovable Cloud to your own Supabase

Lovable Cloud is a managed Supabase project that Lovable owns. To run Travello Manager as your
own SaaS you need a Supabase project in **your** account, plus your own hosting for the web
app. The database schema is plain SQL in this repo, so the move is mostly configuration and a
data copy.

> Nothing in this document has been executed. Each step that touches production data is marked
> **(production)** and should be done in a planned window.

## 9.1 Overview

```mermaid
flowchart LR
  subgraph Before
    L[Lovable hosting] --> LC[(Lovable Cloud Supabase)]
  end
  subgraph After
    H["Your hosting<br/>Cloudflare Workers or Vercel"] --> S[("Your Supabase project")]
    H --> AM[Amadeus]
    META[Meta / WhatsApp] --> H
  end
  LC -. "schema: repo migrations<br/>data + auth users: pg_dump / CSV" .-> S
```

| Step | What                                             | Effort   |
| ---- | ------------------------------------------------ | -------- |
| 1    | Create Supabase project and configure auth       | 1 hour   |
| 2    | Consolidate migrations and apply schema          | 2 hours  |
| 3    | Remove Lovable-only dependencies from code       | 1 day    |
| 4    | Set up hosting, env vars and secrets             | 2 hours  |
| 5    | Test on staging with a copy of production data   | 1–2 days |
| 6    | Cutover: freeze, copy data and users, switch DNS | 2 hours  |

## 9.2 Step 1: create your Supabase project

1. Create a project at supabase.com. For agencies in Bangladesh pick **Southeast Asia
   (Singapore)** or **South Asia (Mumbai)** for latency.
2. Create **two** projects: `travello-staging` and `travello-prod`.
3. Auth settings (Authentication → Settings):
   - Site URL: your production domain, e.g. `https://app.yourdomain.com`.
   - Redirect URLs: production, staging, `http://localhost:8080`, and the mobile deep link later.
   - Enable "Confirm email", leaked password protection, and minimum password length 8+.
   - Custom SMTP (Resend, Postmark or SES) with your domain so emails do not come from Supabase.
   - Google provider: create an OAuth client in Google Cloud Console, add the Supabase callback
     URL, paste client id and secret in Supabase.
4. Enable Point-in-Time Recovery on the production project when you go live (paid plan).

## 9.3 Step 2: schema

Move everything to the Supabase CLI layout so there is one migration history:

```bash
bun add -d supabase
npx supabase init                    # keeps existing supabase/migrations
# copy drizzle migrations after the last supabase one, keeping order
cp drizzle/migrations/0000_booking_hotel_confirmation_details.sql supabase/migrations/20261105000000_booking_hotel_confirmation_details.sql
cp drizzle/migrations/0001_scope_permissions_catalog_read_access.sql supabase/migrations/20261130000000_scope_permissions_catalog_read_access.sql
cp drizzle/migrations/0002_restrict_direct_financial_writes.sql supabase/migrations/20261130000100_restrict_direct_financial_writes.sql
cp drizzle/migrations/0003_fix_create_api_key_search_path.sql supabase/migrations/20261130000200_fix_create_api_key_search_path.sql
npx supabase link --project-ref <staging-ref>
npx supabase db push                 # applies all migrations
npx supabase gen types typescript --linked > src/integrations/supabase/types.ts
```

Then delete `drizzle/`, `drizzle.config.ts` and the drizzle dev dependencies, update
`tests/db/run.sh` to read only `supabase/migrations`, and add a CI step that runs
`supabase db lint`. Run **Advisors** (Database → Advisors) in the Supabase dashboard and fix
anything flagged.

## 9.4 Step 3: remove Lovable-only code

| Lovable piece                                                                | Replace with                                                                                                                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@lovable.dev/cloud-auth-js` (`src/integrations/lovable`) for Google sign-in | **Done:** `auth.tsx` uses `supabase.auth.signInWithOAuth` automatically when `VITE_SUPABASE_URL` is not a Lovable Cloud URL                                               |
| `previewAuthStorage.ts` (session broker for the Lovable editor iframe)       | Remove; use default `localStorage` storage in `client.ts`                                                                                                                 |
| `@lovable.dev/webhooks-js` in the WhatsApp webhook                           | **Done:** the webhook also accepts direct Meta deliveries (`GET` verify handshake + `X-Hub-Signature-256`) when `WHATSAPP_APP_SECRET` and `WHATSAPP_VERIFY_TOKEN` are set |
| `lovable-error-reporting.ts`                                                 | Sentry (`@sentry/react` + server SDK)                                                                                                                                     |
| `@lovable.dev/vite-tanstack-config`                                          | Can stay (public npm package). To drop it, write a plain `vite.config.ts` with `tanstackStart()`, `viteReact()`, `tailwindcss()`, `tsconfigPaths()` and `nitro()`         |
| "Connect Supabase in Lovable Cloud" error messages                           | Generic "missing environment variable" messages                                                                                                                           |
| `LOVABLE_DB_MIGRATION_URL` in `drizzle.config.ts`                            | Removed with drizzle                                                                                                                                                      |
| `AGENTS.md` Lovable block, `.lovable/`                                       | Remove once the repo is disconnected from Lovable                                                                                                                         |

Do this on a branch. If you want to keep using the Lovable editor during the transition, keep
the default branch Lovable-compatible until cutover.

## 9.5 Step 4: hosting

The production build already targets Cloudflare Workers through Nitro
(`.output/server/wrangler.json` is generated), so Cloudflare is the smallest change.

**Option A: Cloudflare Workers (recommended, least change)**

```bash
bun run build
npx wrangler login
npx wrangler deploy --config .output/server/wrangler.json
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY   # repeat for each server secret
```

Add the custom domain in Cloudflare and connect GitHub for automatic deploys.

**Option B: Vercel (chosen)**

No config change is needed: Nitro detects the Vercel build environment and emits
`.vercel/output` (verified with `VERCEL=1 bun run build`). Import the repo in Vercel (framework
preset "Other", build command `bun run build`, install `bun install --frozen-lockfile`), set the environment variables
from [02-setup.md](02-setup.md#environment-variables), and add the custom domain.

Either way, set these per environment: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
`VITE_SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `AMADEUS_*`, `META_*`, `WHATSAPP_*`. Replace the committed `.env`
values with your project's public URL and publishable key.

## 9.6 Step 5: data and users

You need both the `public` schema data **and** the `auth.users` / `auth.identities` rows,
because every table references user ids.

1. Ask Lovable support (or check _Cloud → Database_ in the Lovable editor) for a direct Postgres
   connection string or a full export of the Lovable Cloud project. A `pg_dump` is by far the
   cleanest route.
2. With a connection string **(production read)**:
   ```bash
   pg_dump "$LOVABLE_DB_URL" --data-only --schema=public \
     --exclude-table=public.permissions -Fc -f public.dump
   pg_dump "$LOVABLE_DB_URL" --data-only --table=auth.users --table=auth.identities \
     -Fc -f auth.dump
   ```
   Restore into **staging** first:
   ```bash
   pg_restore --data-only --disable-triggers -d "$STAGING_DB_URL" auth.dump
   pg_restore --data-only --disable-triggers -d "$STAGING_DB_URL" public.dump
   ```
   Restoring `auth.users` keeps user ids and password hashes, so users sign in with the same
   password. Run the reconciliation queries below.
3. Without a connection string: export each table as CSV from the Lovable Cloud table editor and
   import in dependency order (organizations → roles → profiles → org_members → masters →
   transactions → journals). Users cannot keep passwords this way: create them with the Supabase
   Admin API using the same UUIDs and send each a password-reset email.

Reconciliation checks after restore (run on old and new, compare):

```sql
select count(*) from organizations;
select count(*) from journal_entries;
select sum(debit) - sum(credit) as imbalance from journal_entry_lines;  -- must be 0
select organization_id, sum(debit), sum(credit) from journal_entry_lines group by 1;
select max(next_value), doc_type from document_sequences group by 2;    -- numbering continues
```

## 9.7 Step 6: cutover (production)

1. Announce a short maintenance window.
2. Put the Lovable app in read-only mode (or ask users to stop) and take the final dump.
3. Restore into `travello-prod`, run reconciliation.
4. Deploy the new hosting with production env vars; smoke test sign-in and one read per module
   with a test account.
5. Point the domain to the new hosting; update Meta and WhatsApp webhook URLs and the Google
   OAuth redirect URIs.
6. Keep the Lovable project untouched for two weeks as a fallback, then archive it.

## 9.8 After the move

- Branch protection on `main`, required CI checks, preview deploys per PR against staging.
- Supabase branching or a staging project for migration review.
- Scheduled `pg_dump` to your own storage in addition to Supabase backups.
