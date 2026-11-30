# 3. Architecture

## 3.1 System context

```mermaid
flowchart LR
  subgraph Users
    staff[Agency staff<br/>browser / PWA]
  end

  subgraph Edge["Lovable hosting (Cloudflare Workers via Nitro)"]
    ssr[TanStack Start<br/>SSR + static assets]
    sfn[Server functions<br/>createServerFn]
    hooks[Public API routes<br/>/api/public/*]
  end

  subgraph Supabase["Supabase (Lovable Cloud today)"]
    auth[Auth<br/>JWT sessions]
    rest[PostgREST API]
    db[(Postgres<br/>RLS + PL/pgSQL RPCs)]
  end

  amadeus[Amadeus Self-Service API]
  meta[Meta Lead Ads]
  wa[WhatsApp via Lovable connector]
  google[Google OAuth via Lovable broker]

  staff -- HTML/JS --> ssr
  staff -- "supabase-js (publishable key + user JWT)" --> rest
  staff -- sign in --> auth
  staff -- "RPC with Bearer JWT" --> sfn
  sfn -- verify JWT --> auth
  sfn --> amadeus
  rest --> db
  auth --> db
  meta -- signed webhook --> hooks
  wa -- signed webhook --> hooks
  hooks -- service role --> rest
  staff -. OAuth .-> google
```

Key point: **most data traffic goes straight from the browser to Supabase** using `supabase-js`
with the user's session. Security therefore lives in Postgres: Row Level Security policies scope
every read to the user's organization, and every money-moving write is a `SECURITY DEFINER`
PL/pgSQL function that checks permissions and writes the business row, its journal entry and its
audit row in one transaction. The TanStack Start server is used for SSR, the Amadeus proxy
(secrets must stay server-side) and inbound webhooks.

## 3.2 Layered view and MVC mapping

The app is not a classic server-side MVC framework, but the responsibilities map cleanly:

```mermaid
flowchart TB
  subgraph View["View (presentation)"]
    routes["src/routes/**.tsx<br/>page components"]
    comps["src/components/*.tsx<br/>dialogs, tables, charts"]
    ui["src/components/ui/*<br/>shadcn primitives"]
  end
  subgraph Controller["Controller (application / orchestration)"]
    loaders["Route beforeLoad guards<br/>(auth, membership)"]
    rq["TanStack Query hooks<br/>useQuery / useMutation in pages"]
    lib["src/lib/<module>.ts<br/>query factories + mutation functions"]
    sf["src/lib/*.functions.ts<br/>server functions (Zod validated)"]
    api["src/routes/api/public/*<br/>webhook handlers"]
  end
  subgraph Model["Model (domain + data)"]
    rpc["PL/pgSQL RPCs<br/>create_ticket, post_invoice, ..."]
    rls["RLS policies + has_permission()"]
    tables[("Tables, views, triggers")]
    types["src/integrations/supabase/types.ts<br/>generated DB types"]
  end
  routes --> comps --> ui
  routes --> rq --> lib
  lib -- "supabase.from() / supabase.rpc()" --> rpc
  lib --> tables
  sf --> lib
  api --> tables
  rpc --> tables
  rls --- tables
  types -.-> lib
```

| MVC role                  | Lives in                                                                                                                                                                                              | Responsibility                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Model**                 | `supabase/migrations`, `drizzle/migrations` (tables, enums, views, triggers, RPCs, RLS); `src/integrations/supabase/types.ts`                                                                         | Business rules and invariants: double entry, document numbering, lifecycle transitions, tenant isolation, permission checks, audit |
| **Model (client mirror)** | Types and pure helpers in `src/lib/*.ts` (`TicketStatus`, `allowedActions`, labels)                                                                                                                   | UI-side copies of enums and allowed transitions so the UI only offers valid actions; the database is the authority                 |
| **Controller**            | `src/lib/<module>.ts` (query factories such as `ticketListQuery`, mutations such as `createTicket` that call `supabase.rpc`), `src/lib/*.functions.ts`, `src/routes/api/public/*`, route `beforeLoad` | Fetch and mutate data, validate input (Zod in server functions and forms), map DB rows to view models, cache invalidation          |
| **View**                  | `src/routes/_authenticated/*.tsx`, `src/components/*.tsx`, `src/components/ui/*`                                                                                                                      | Render pages, forms (React Hook Form + Zod), tables, charts; no business math beyond display                                       |

### Module map (feature → files)

| Feature             | View (route / components)                                                                                                                          | Controller (`src/lib`)                        | Model (main RPCs)                                                                                                                                                         |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Organization, auth  | `auth.tsx`, `_authenticated/onboarding.tsx`, `route.tsx`, `app-shell.tsx`                                                                          | `org.ts`                                      | `create_organization`, `seed_org_defaults`, `current_org_ids`, `has_permission`                                                                                           |
| Clients, passengers | `clients.*.tsx`                                                                                                                                    | `clients.ts`                                  | `create_client`, views `v_client_ledger`, `v_client_statement`                                                                                                            |
| Bookings            | `bookings.*.tsx`, `booking-confirmation.$bookingId.tsx`, `new-booking-dialog`, `booking-lifecycle-dialog`, `issue-ticket-dialog`                   | `bookings.ts`                                 | `create_booking_with_hotel`, `booking_lifecycle_action`, `issue_ticket_from_booking`                                                                                      |
| Tickets             | `tickets.*.tsx`, `new-ticket-dialog`, `quick-ticket-dialog`, `ticket-lifecycle-dialog`                                                             | `tickets.ts`                                  | `create_ticket`, `create_ticket_quick`, `ticket_lifecycle_action`                                                                                                         |
| Airlines, fares     | `airlines.*.tsx`, `new-airline-dialog`, `airline-fare-dialog`                                                                                      | `airlines.ts`                                 | `create_airline`, `upsert_airline_fare`                                                                                                                                   |
| GDS rates           | `gds.index.tsx`                                                                                                                                    | `gds.functions.ts` → `gds.server.ts`          | (Amadeus REST)                                                                                                                                                            |
| Visa                | `visa.*.tsx`, `new-visa-dialog`, `visa-lifecycle-dialog`, `visa-bill-dialog`                                                                       | `visa.ts`                                     | `create_visa_application`, `visa_lifecycle_action`, `create_supplier_bill_from_visas`                                                                                     |
| Packages            | `packages.*.tsx`, `new-package-dialog`, `package-lifecycle-dialog`                                                                                 | `packages.ts`                                 | `create_package`, `package_lifecycle_action`                                                                                                                              |
| Invoices, payments  | `invoices.*.tsx`, `payments.index.tsx`, `new-invoice-dialog`, `client-payment-dialog`                                                              | `invoices.ts`                                 | `create_invoice`, `create_invoice_from_sales`, `post_invoice`, `void_invoice`, `create_client_payment`                                                                    |
| Suppliers           | `suppliers.*.tsx`, `new-supplier-dialog`, `supplier-bill-dialog`, `supplier-payment-dialog`                                                        | `suppliers.ts`                                | `create_supplier`, `create_supplier_bill*`, `post_supplier_bill`, `void_supplier_bill`, `create_supplier_payment`                                                         |
| Accounting          | `accounting.tsx`, `accounts.index.tsx`, `journal.*.tsx`, `ledger.index.tsx`, `account-dialog`, `financial-account-dialog`, `manual-journal-dialog` | `accounts.ts`, `journal.ts`                   | `create_account`, `update_account`, `set_account_mapping`, `create_financial_account`, `create_manual_journal`, `reverse_journal`, `post_journal`, view `v_trial_balance` |
| Dashboard           | `dashboard.tsx`, `dashboard-charts.tsx`                                                                                                            | `visa.ts` (`dashboardKpisQuery`), `charts.ts` | `dashboard_kpis`, `dashboard_charts`                                                                                                                                      |
| Marketing           | `marketing.*.tsx`, `marketing-leads-panel`, `lead-table`                                                                                           | `leads.ts`, `marketing.server.ts`             | table `marketing_leads`, `marketing_webhook_events`                                                                                                                       |
| Administration      | `admin.*.tsx`, `settings.tsx`                                                                                                                      | `admin.ts`                                    | `create_role`, `set_role_permissions`, `set_member_*`, `create_api_key`, `revoke_api_key`                                                                                 |

## 3.3 Folder structure

```text
src/
  routes/                  file-based routes (TanStack Router)
    __root.tsx             HTML shell, QueryClient provider, auth-state listener, theme
    index.tsx, auth.tsx    public landing and sign-in
    _authenticated/        all signed-in pages; route.tsx is the auth + membership guard
    api/public/            unauthenticated HTTP endpoints (webhooks)
  components/              feature components (dialogs, tables, charts, app shell)
    ui/                    shadcn/ui primitives
  lib/                     per-feature data access, types and helpers; *.functions.ts are
                           server functions, *.server.ts are server-only modules
  integrations/            Lovable-generated Supabase and auth clients (do not edit)
  start.ts                 global middleware: auth header attacher, CSRF, error page
  server.ts                SSR entry wrapper that normalises crash responses
supabase/migrations/       original SQL schema
drizzle/migrations/        newer SQL migrations
tests/db/                  migration + RLS security checks
docs/                      this documentation
```

## 3.4 Request flows

### Reading data (example: ticket list)

```mermaid
sequenceDiagram
  autonumber
  participant P as tickets.index.tsx
  participant Q as TanStack Query
  participant L as lib/tickets.ts
  participant S as supabase-js
  participant DB as Postgres (RLS)
  P->>Q: useQuery(ticketListQuery(orgId, filters))
  Q->>L: queryFn()
  L->>S: from("tickets").select(cols).eq("organization_id", orgId)
  S->>DB: GET /rest/v1/tickets (apikey + Bearer user JWT)
  DB->>DB: policy: organization_id in current_org_ids() and has_permission(uid, org, 'ticket.view')
  DB-->>S: rows for this org only
  S-->>Q: data cached by key
  Q-->>P: render table
```

### Writing money (example: refund a ticket)

```mermaid
sequenceDiagram
  autonumber
  participant D as ticket-lifecycle-dialog
  participant M as useMutation
  participant L as lib/tickets.ts
  participant DB as ticket_lifecycle_action() SECURITY DEFINER
  D->>M: submit (zod-validated form)
  M->>L: ticketLifecycleAction(...)
  L->>DB: supabase.rpc("ticket_lifecycle_action", {...})
  DB->>DB: has_permission(auth.uid(), org, 'ticket.refund')?
  DB->>DB: lock ticket row, check allowed transition
  DB->>DB: insert ticket_transactions
  DB->>DB: post_journal(...) balanced debit/credit lines
  DB->>DB: insert audit_logs
  DB-->>L: ok (single transaction, all or nothing)
  L-->>M: success
  M->>M: invalidateQueries(["tickets", ...])
```

### Server function (example: flight search)

```mermaid
sequenceDiagram
  autonumber
  participant B as gds.index.tsx
  participant A as attachSupabaseAuth (client middleware)
  participant F as searchGdsFlights (server)
  participant MW as requireSupabaseAuth
  participant AM as Amadeus API
  B->>A: searchGdsFlights({ data })
  A->>F: POST /_serverFn/... Authorization: Bearer JWT
  F->>MW: verify JWT with Supabase getClaims
  MW-->>F: userId, claims
  F->>F: Zod parse input
  F->>AM: OAuth client-credentials token (cached), GET /v2/shopping/flight-offers
  AM-->>F: offers
  F-->>B: { ok: true, offers } or typed failure
```

### Inbound webhook (Meta Lead Ads)

```mermaid
sequenceDiagram
  participant Meta
  participant H as /api/public/meta/leads
  participant MS as marketing.server.ts (service role)
  participant DB as Postgres
  Meta->>H: POST lead payload + X-Hub-Signature-256
  H->>H: HMAC-SHA256(body, META_APP_SECRET), timing-safe compare
  H->>MS: resolveOrgForProvider("meta_leads")
  MS->>DB: first org with integration connected (see audit: single-tenant)
  H->>MS: recordDelivery (dedupe) then upsertLead per lead
  MS->>DB: insert marketing_webhook_events, upsert marketing_leads
  H-->>Meta: 200 { ok: true }
```

## 3.5 Authentication and authorization flow

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant A as /auth
  participant SA as Supabase Auth
  participant G as _authenticated/route.tsx
  participant O as /onboarding
  participant DB as Postgres
  U->>A: email + password (or Google)
  A->>SA: signInWithPassword / signUp
  SA-->>A: session (access JWT + refresh token) stored in localStorage
  A->>G: navigate /dashboard
  G->>SA: getUser()
  alt no user
    G-->>U: redirect /auth
  end
  G->>DB: membershipQuery: org_members + role + role_permissions
  alt no active membership
    G-->>O: redirect /onboarding
    O->>DB: rpc create_organization(name) seeds roles, chart of accounts, owner membership
  end
  G-->>U: render page, UI hides actions via can(membership, code)
  Note over U,DB: Every query and RPC is re-checked in Postgres (RLS + has_permission). UI checks are convenience only.
```

Authorization layers, outermost to innermost:

1. **Route guard** (`_authenticated/route.tsx`): signed in, has an active membership.
2. **UI permission checks** (`can(membership, "ticket.refund")`): hide buttons the role cannot use.
3. **RLS policies**: every table has RLS enabled; reads require `organization_id in current_org_ids()` plus a view permission.
4. **RPC checks**: each `SECURITY DEFINER` function calls `has_permission(auth.uid(), _org, '<code>')`, checks that referenced rows (client, supplier, ...) belong to the same org, and runs in one transaction.
5. **Server functions**: `requireSupabaseAuth` middleware validates the JWT; CSRF middleware protects `serverFn` calls.

## 3.6 Accounting core

Every financial event posts a balanced journal entry through `post_journal`. Entries are
immutable; corrections use `reverse_journal`. Balances (client due, supplier payable, cash, bank)
are always derived from journal lines or settlement views, never stored as editable numbers.
Account roles (receivable, payable, revenue per service, cost of sales, cash and bank) are mapped
per organization in `account_mappings`, so agencies can rename or restructure their chart of
accounts. See [architecture/02-accounting-and-lifecycles.md](architecture/02-accounting-and-lifecycles.md)
for the posting rules per event.

## 3.7 Cross-cutting concerns

| Concern        | How it is handled today                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Errors         | `start.ts` error middleware and `server.ts` wrapper render a friendly 500 page; `error-capture.ts` keeps the last SSR error for logs; Sonner toasts in the UI |
| Validation     | Zod in forms and server functions; the database re-validates (constraints, RPC checks)                                                                        |
| Caching        | TanStack Query per query key; `membership` cached 30 s; cache cleared on sign-out                                                                             |
| Theming        | `theme-provider.tsx` light/dark                                                                                                                               |
| Responsiveness | Sidebar collapses to a sheet on mobile; tables scroll horizontally                                                                                            |
| Observability  | Console logs only. No error tracking or metrics yet (see roadmap)                                                                                             |
