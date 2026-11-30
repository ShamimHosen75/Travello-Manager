# 7. SaaS readiness

Goal: sell Travello Manager to many agencies on monthly plans, on infrastructure you own.

The foundation is good: every table already has `organization_id`, RLS is on everywhere, and
money logic sits in transactional database functions. What is missing is mostly the _business_
layer of a SaaS (signup funnel, invites, billing, plan limits, platform admin) and a few
multi-tenant fixes.

## 7.1 Readiness scorecard

| Area                            | Today                                        | Needed for paid launch                                                         | Priority     |
| ------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------ | ------------ |
| Tenant isolation (data)         | RLS on all tables, RPC-only financial writes | Keep the `tests/db` isolation suite growing with every table                   | Done/ongoing |
| Tenant isolation (integrations) | Webhooks routed to first org                 | Per-tenant routing                                                             | P0           |
| Team onboarding                 | No invites                                   | Email invites with role, accept flow, seat counting                            | P0           |
| Auth                            | Email/password, Google                       | Password reset, email templates on your domain, optional 2FA (TOTP) for owners | P0           |
| Billing                         | None                                         | Plans, trials, subscriptions, dunning, invoices to agencies                    | P0           |
| Plan limits                     | None                                         | Seats, monthly transactions, modules per plan, enforced in DB                  | P1           |
| Platform admin                  | None                                         | Super-admin console: tenants, plans, usage, impersonation with audit           | P1           |
| Org settings                    | Read-only                                    | Edit profile, logo, currency, FY, invoice prefix, tax                          | P1           |
| Branches                        | Columns exist, no UI                         | Branch CRUD, branch filter on lists and reports                                | P2           |
| Documents                       | None                                         | Supabase Storage private buckets per org, signed URLs, passport scans          | P1           |
| Reports                         | Ledgers, trial balance                       | P&L, balance sheet, sales reports, CSV/PDF export                              | P1           |
| Notifications                   | None                                         | Email (Resend/Postmark) for invoices, dues, visa deadlines                     | P2           |
| Public API                      | Keys issued, no API                          | Versioned REST API with key auth + rate limits, or hide page                   | P2           |
| Outgoing webhooks               | Saved, never sent                            | Queue + signed delivery + retries, or hide page                                | P2           |
| Observability                   | Console logs                                 | Sentry, structured logs, uptime checks, DB advisors                            | P0           |
| Backups / DR                    | Provider default                             | Supabase PITR, tested restore, export per tenant                               | P0           |
| Legal                           | None                                         | Terms, privacy policy, DPA, data retention and deletion process                | P0           |

## 7.2 Multi-tenancy model

Keep **shared database, shared schema, row-level isolation** (the current design). It is the
right fit for hundreds to low thousands of agencies, keeps migrations simple, and RLS gives
strong isolation when tested. Upgrade paths if a large customer needs it: dedicated Supabase
project per enterprise tenant using the same migrations.

Rules to keep it safe as the code grows:

1. Every new table: `organization_id uuid not null references organizations`, RLS enabled,
   SELECT policy using `current_org_ids()` + permission, **no** direct write policy if the
   table holds money or audit data.
2. Every new RPC: `SECURITY DEFINER`, `set search_path = public`, first line checks
   `has_permission(auth.uid(), _org, ...)`, and verifies every referenced id belongs to `_org`.
3. Every new table gets a row in the isolation test suite.
4. Never use the service-role client from code paths reachable by a user request, except
   webhook handlers that verify a signature first.
5. Add composite indexes starting with `organization_id` for every list query.

### Integrations per tenant

Store provider identifiers on the tenant's `integrations` row and route on them:

| Provider       | Route on                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Meta Lead Ads  | `entry[].id` (page id) → `integrations.config->>'page_id'`                                        |
| WhatsApp Cloud | `metadata.phone_number_id` → `integrations.config->>'phone_number_id'`                            |
| Amadeus        | Per-tenant API keys stored encrypted (Supabase Vault), or one platform key with per-tenant quotas |

Unknown identifiers should be stored with `organization_id = null` and surfaced in the
platform admin console, never assigned to a guessed tenant.

## 7.3 Billing

Recommended: **Stripe Billing** (or **Paddle** / **Lemon Squeezy** if you want a merchant of
record to handle VAT for you; for Bangladesh-based customers consider **SSLCommerz** or
**bKash** for local payment methods alongside Stripe for international).

Data model additions:

```sql
create table plans (
  code text primary key,            -- 'starter', 'growth', 'enterprise'
  name text not null,
  monthly_price numeric not null,
  seat_limit int,                   -- null = unlimited
  monthly_txn_limit int,
  features jsonb not null default '{}'  -- {"gds": true, "marketing": false}
);

create table subscriptions (
  organization_id uuid primary key references organizations,
  plan_code text not null references plans,
  status text not null,             -- trialing | active | past_due | canceled
  provider text not null,           -- 'stripe'
  provider_customer_id text,
  provider_subscription_id text,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  updated_at timestamptz not null default now()
);
```

Flow:

```mermaid
sequenceDiagram
  participant O as Owner
  participant App
  participant S as Stripe
  participant W as /api/public/stripe/webhook
  participant DB
  O->>App: choose plan
  App->>S: create Checkout Session (customer = org)
  S-->>O: hosted checkout
  S->>W: checkout.session.completed / invoice.paid / customer.subscription.updated
  W->>W: verify Stripe signature
  W->>DB: upsert subscriptions (service role)
  App->>DB: plan_allows(org, feature) checked in RPCs and UI
```

Enforce limits in the database (for example a `plan_allows(_org, 'gds')` helper and a seat
check inside `accept_invitation`), not only in the UI. Put organizations in read-only mode when
`status = 'past_due'` for longer than a grace period instead of deleting anything.

## 7.4 Platform (super) admin

- Separate `platform_admins` table (user ids), checked by dedicated RPCs; never reuse tenant
  roles.
- Console pages: tenants list with plan, seats, usage, last activity; subscription overrides;
  suspend / reactivate (`organizations.status` already has `active | suspended | trial`).
- Impersonation only with an audit trail and time limit, or prefer read-only support views.

## 7.5 Security hardening checklist

- [x] RLS on all tables, views with `security_invoker`
- [x] Financial writes only through RPCs
- [x] Signed webhooks with timing-safe compare
- [ ] Per-tenant webhook routing
- [ ] Password reset, email confirmation required, leaked-password protection (Supabase setting)
- [ ] TOTP 2FA for owners/admins (Supabase MFA)
- [ ] Rate limiting on auth, webhooks and server functions (Cloudflare / Vercel firewall)
- [ ] Security headers: CSP, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`
- [ ] Sentry with PII scrubbing
- [ ] Run Supabase security and performance advisors after every migration
- [ ] Dependency scanning (Dependabot / `bun audit`) and secret scanning on GitHub
- [ ] Audit log retention policy and tamper evidence (hash chain or append-only export)
- [ ] Data export and account deletion per tenant (GDPR-style requests)

## 7.6 Suggested packaging

| Plan    | For                    | Includes                                                       |
| ------- | ---------------------- | -------------------------------------------------------------- |
| Starter | 1–3 staff agencies     | Tickets, visa, invoices, payments, ledgers; 3 seats            |
| Growth  | Growing agencies       | + packages, bookings, supplier bills, roles, 10 seats, reports |
| Pro     | Multi-branch operators | + branches, GDS rates, marketing leads, API, unlimited seats   |

A 14-day trial without a card, created at onboarding, is the lowest-friction start.
