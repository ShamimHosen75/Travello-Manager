# Travello-Manager — Architecture & Product Specification (v0.1, for review)

Status: **design only — no implementation code produced yet.**

## 0. Stack deviation (must be acknowledged before Phase 5)

This project runs on Lovable's fixed stack: **TanStack Start v1 (React 19, Vite 7, SSR + server functions) on Cloudflare Workers**, not Next.js App Router. Next.js/Vercel cannot be installed here. Everything else in the spec is honoured 1:1:

| Spec | Here |
|---|---|
| Next.js App Router route handlers / server actions | TanStack Start file routes + `createServerFn` (typed RPC) + `src/routes/api/public/*` for webhooks |
| React Server Components | SSR route loaders + server functions |
| Vercel deploy | Lovable hosting (Cloudflare Workers edge) |
| Supabase (Auth, Postgres, Storage, RLS) | Lovable Cloud = managed Supabase (identical API, migrations, RLS) |
| TS strict, Tailwind, shadcn/ui, RHF, Zod, TanStack Query, Zustand, Recharts, Vitest, RTL, Playwright | unchanged |

Consequence for server runtime: no `child_process`, `sharp`, or native addons. PDF/Excel export must use pure-JS/WASM libraries or be pushed to an async job (see §19).

## 1. Product Requirement Document (condensed)

**Product.** Back-office ERP for travel agencies: air ticketing, visa processing, tour packages — with a full double-entry accounting core underneath every sale, payment and expense.

**Primary users.** Owner, Admin, Manager, Accountant, Ticketing Executive, Visa Executive, Sales Executive, Viewer.

**Core jobs to be done.**
1. Issue/reissue/void/refund tickets with accurate per-ticket cost and profit.
2. Process visa applications with document checklists and passport custody tracking.
3. Sell packages and record bookings by pax mix.
4. Invoice clients, collect payments, allocate payments across invoices, know true dues.
5. Record supplier bills and payments, know true payables.
6. Track cash / bank / mobile-banking balances derived from the ledger.
7. Produce trial balance, P&L, balance sheet, and ~20 operational reports.
8. Enforce who may see profit, post journals, approve refunds and cancellations.

**Non-functional targets.** p95 list-page TTFB < 800 ms at 1M ticket rows; server-side pagination everywhere; all money `numeric(18,2)`; every posted financial record immutable; RLS-enforced tenant isolation verified by test; audit log on every financial mutation.

**Out of scope for v1 (architecture prepared, not built):** multi-currency revaluation, email/SMS/WhatsApp delivery, Expo app, async export workers, branch-level P&L consolidation.

**Documented assumptions (all configurable).**
| # | Assumption | Configurable via |
|---|---|---|
| A1 | Accrual accounting; revenue recognised at invoice posting, not at travel date | org setting `revenue_recognition` |
| A2 | Base currency BDT, timezone Asia/Dhaka, financial year Jul–Jun | `organizations` |
| A3 | Invoice numbering `TM-INV-{FY}-{000001}`, per-org atomic sequence | `document_sequences` |
| A4 | AIT treated as a supplier-side cost component of ticket cost, not a receivable | `tax_settings` |
| A5 | One org = one legal entity; branches are cost centres, not separate ledgers | `branches.is_ledger_entity` (future) |
| A6 | Refunds create reversal + adjustment journals; nothing is deleted | fixed invariant |
| A7 | Client opening balance posts as an AR journal against Opening Balance Equity | fixed invariant |
| A8 | Profit visibility is a permission (`report.view_profit`), off by default for Sales/Viewer | roles |

## 2. System architecture

```text
Browser (React 19 PWA, shadcn/ui, TanStack Query, Zustand for UI-only state)
   |  typed RPC (createServerFn, bearer = Supabase session)
   v
TanStack Start server layer (edge)
   route loaders (read)      server functions (mutations)
        |                          |
        |                    authorize() -> Zod parse -> service -> RPC/tx -> audit
        v                          v
Supabase Postgres  ── RLS (organization_id) ── plpgsql functions for atomic money ops
Supabase Auth (JWT)      Supabase Storage (private buckets + signed URLs)
```

Layering (Clean Architecture, pragmatic):
- `features/<module>/` — UI, hooks, schemas, `*.functions.ts` (server fns) per module.
- `lib/authorization/` — `requirePermission`, membership resolution, org-ownership guards.
- `lib/accounting/` — journal builders, one builder per accounting event.
- `lib/validation/` — shared Zod primitives (money, dates, phone, passport).
- `services/` — one file per aggregate (`ticketService`, `invoiceService`, …); no god-service.
- Database functions own anything requiring a transaction + lock (numbering, posting, allocation).

Read/write rule: reads may go through RLS-scoped queries from server functions; **all money writes go through a single plpgsql function per workflow** so BEGIN/COMMIT covers ticket + invoice + supplier bill + journal + audit atomically.

## 3. Domain model

Aggregates and their invariants:

| Aggregate | Root | Invariant |
|---|---|---|
| Organization | `organizations` | owns every other row via `organization_id` |
| Party | `clients`, `suppliers` | balance derived, never stored as truth |
| Passenger | `passengers` | belongs to client + org |
| Sale | `tickets`, `visa_applications`, `package_bookings` | cost/profit computed server-side |
| Ticket history | `ticket_transactions` | append-only |
| Billing | `invoices` + `invoice_items` | grand_total = Σ items ± discount/tax/service |
| Receivable settlement | `payments` + `payment_allocations` | Σ allocations ≤ payment.amount and ≤ invoice balance |
| Payable | `supplier_bills` + items + `supplier_payments` + allocations | same shape as receivable |
| Ledger | `journal_entries` + `journal_entry_lines` | Σdebit = Σcredit, enforced by trigger |
| Money container | `financial_accounts` | balance = Σ journal lines, never a column |
| Governance | `roles`, `permissions`, `audit_logs`, `approvals` | audit append-only |
