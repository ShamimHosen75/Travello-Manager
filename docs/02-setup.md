# 2. Setup and environment

## Prerequisites

- [Bun](https://bun.sh) 1.2 or newer (the lockfile is `bun.lock`). Node 22+ is needed for some tooling.
- A Supabase project. Today the app uses the Lovable Cloud project in the committed `.env`.
- Optional: Docker or a local PostgreSQL 15+ for `bun run test:db`.

## Install and run

```bash
bun install --frozen-lockfile
bun run dev        # http://localhost:8080
```

`bunfig.toml` enforces a 24-hour minimum release age for new package versions (supply-chain
guard). Only the listed `@lovable.dev/*` packages bypass it.

## Environment variables

| Variable                                       | Where used                     | Notes                                                                                   |
| ---------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`                            | browser client                 | Public. Supabase API URL                                                                |
| `VITE_SUPABASE_PUBLISHABLE_KEY`                | browser client                 | Public publishable (anon) key. Safe in the bundle; RLS protects data                    |
| `VITE_SUPABASE_PROJECT_ID`                     | tooling                        | Public                                                                                  |
| `SUPABASE_URL`                                 | server functions, webhooks     | Same value as the VITE one                                                              |
| `SUPABASE_PUBLISHABLE_KEY`                     | auth middleware                | Same value as the VITE one                                                              |
| `SUPABASE_SERVICE_ROLE_KEY`                    | `client.server.ts` (webhooks)  | **Secret.** Bypasses RLS. Never commit, never expose to the browser                     |
| `AMADEUS_API_KEY`, `AMADEUS_API_SECRET`        | `gds.server.ts`                | Secret. Enables live flight/hotel rates                                                 |
| `AMADEUS_ENV`                                  | `gds.server.ts`                | `production` for live data, anything else uses the Amadeus test API                     |
| `META_VERIFY_TOKEN`, `META_APP_SECRET`         | `/api/public/meta/leads`       | Secret. Meta webhook verify token and HMAC signing secret                               |
| `WHATSAPP_API_KEY`                             | `/api/public/whatsapp/webhook` | Secret. Lovable connector mode: Lovable webhook signing secret                          |
| `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | `/api/public/whatsapp/webhook` | Secret. Direct Meta WhatsApp Cloud API mode (self-hosted): HMAC secret and verify token |
| `LOVABLE_DB_MIGRATION_URL`                     | `drizzle.config.ts`            | Secret. Postgres URL used by drizzle-kit                                                |

Only `VITE_*` values reach the browser bundle. Server secrets are set in the hosting
platform (Lovable: _Cloud → Secrets_; Vercel/Cloudflare: project environment variables) and are
never committed. The committed `.env` holds public values only. Copy `.env.example` to
`.env.local` to override them locally (`*.local` is git-ignored).

## Database migrations

There are two migration folders, both plain SQL, applied in this order:

1. `supabase/migrations/*.sql`: the original schema (Sep 2026), created by Lovable's Supabase
   integration.
2. `drizzle/migrations/*.sql`: newer changes (Nov 2026). Lovable switched to drizzle-kit;
   `drizzle/schema.ts` is intentionally empty, the SQL files are hand-written and listed in
   `drizzle/migrations/meta/_journal.json`.

To create a fresh database (your own Supabase project or local Postgres) apply both folders in
that order. `tests/db/run.sh` does exactly that and is the reference for the order.

## Quality checks

```bash
bun run lint        # must pass in CI
bun run typecheck
bun run test
bun run build
# database checks (needs a Postgres you can create databases on)
docker run -d --name tm-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres bun run test:db
```

GitHub Actions runs all of the above on every push and pull request (`.github/workflows/ci.yml`).

## Deploying

- **Today:** Lovable builds and hosts the app (Cloudflare Workers via Nitro). Publishing happens
  from the Lovable editor.
- **Self-hosted options:** see [09-supabase-migration.md](09-supabase-migration.md#hosting-the-web-app)
  for Vercel / Cloudflare Pages steps once you move off Lovable Cloud.
