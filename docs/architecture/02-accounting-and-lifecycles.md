# Accounting architecture and lifecycles

## 8. Accounting architecture

Double entry only. No balance columns anywhere. Every financial event produces exactly one journal entry (or a reversal + a new entry). Journals are written by `post_journal(p_org, p_date, p_source_type, p_source_id, p_lines jsonb)` which validates Σdebit = Σcredit inside the transaction and returns the entry id. Application code never inserts journal lines directly.

Seeded chart of accounts (per org, extensible, codes configurable):

```text
1000 Assets
  1100 Cash            (Office Cash …)
  1200 Bank            (City Bank, BRAC, DBBL …)
  1300 Mobile Banking  (bKash, Nagad, Rocket)
  1400 Accounts Receivable
  1500 Advance to Suppliers
2000 Liabilities
  2100 Accounts Payable
  2200 Tax Payable
  2300 Customer Advances
3000 Equity
  3100 Owner's Capital
  3900 Opening Balance Equity
4000 Revenue: 4100 Ticket, 4200 Visa, 4300 Package, 4900 Other
5000 Cost of Sales: 5100 Ticket, 5200 Visa, 5300 Package
6000 Expenses: rent, salary, utilities, internet, advertising, transport, stationery, commission, bank charge, other
```

Event → journal map:

| Event | Debit | Credit |
|---|---|---|
| Invoice posted | Accounts Receivable (grand_total) | Revenue by service line, Tax Payable |
| Supplier bill posted | Cost of Sales (by service) | Accounts Payable |
| Client payment | Cash/Bank/Mobile | Accounts Receivable |
| Supplier payment | Accounts Payable | Cash/Bank/Mobile |
| Expense | Expense account | Cash/Bank/Mobile |
| Account transfer | Destination account | Source account |
| Credit note | Revenue (or Sales Return) | Accounts Receivable |
| Client opening balance | Accounts Receivable | Opening Balance Equity |
| Financial account opening balance | Cash/Bank/Mobile | Opening Balance Equity |
| Refund to client | Accounts Receivable / Revenue reversal | Cash/Bank/Mobile (refund paid) |
| Reissue | AR (customer charge) + Cost of Sales (supplier reissue cost) | Revenue + Accounts Payable |

## 9. RBAC permission matrix (seeded)

Permissions: `ticket.{view,create,update,cancel,refund}`, `visa.{view,create,update}`, `package.{view,create,update}`, `invoice.{view,create,update,cancel}`, `payment.{view,create,void}`, `supplier.{view,manage}`, `supplier_payment.create`, `expense.{view,create,approve}`, `accounting.{view,post}`, `report.{view,view_profit}`, `document.{view,upload,delete}`, `user.manage`, `settings.manage`, `audit.view`.

| Role | Grants |
|---|---|
| Owner | all |
| Admin | all except `settings.manage:billing` |
| Manager | all view + sales/visa/package/invoice create+update, `expense.approve`, `report.view_profit`; no `accounting.post`, no `user.manage` |
| Accountant | invoice, payment, supplier_payment, expense, `accounting.*`, `report.*`, `audit.view` |
| Ticketing Executive | ticket view/create/update, client view/create, invoice create, `report.view` (no profit) |
| Visa Executive | visa + document + client view/create, invoice create |
| Sales Executive | client/ticket/visa view+create, `payment.view` |
| Viewer | `*.view` only, no `report.view_profit` |

Enforcement: DB function `has_permission(uid, org, code)` (SECURITY DEFINER, stable) used by both RLS policies and the server-side `requirePermission()` guard. UI merely hides what the server already forbids.

## 10. RLS strategy

- Helper: `current_org_ids()` → orgs where the JWT user has an active `org_members` row (SECURITY DEFINER, avoids recursion).
- Every tenant table: `ENABLE ROW LEVEL SECURITY` + explicit `GRANT SELECT, INSERT, UPDATE, DELETE … TO authenticated; GRANT ALL … TO service_role;` (no `anon` grants anywhere in this product).
- SELECT policy: `organization_id in (select current_org_ids())` **and** the relevant `has_permission(...view)`.
- INSERT/UPDATE: same org predicate + create/update permission; `WITH CHECK` blocks changing `organization_id`.
- DELETE: no policy at all on financial tables (tickets, invoices, payments, bills, journals, ticket_transactions, audit_logs) — deletion is impossible via the API by construction.
- Posted-immutability: BEFORE UPDATE triggers reject changes to posted/void rows except the allowed status transitions.
- `audit_logs`: INSERT + SELECT (with `audit.view`) only.
- Storage: private buckets, path prefix `{organization_id}/…`, policies matching `current_org_ids()`, access only via signed URLs.
- Tests: a Playwright/Vitest suite signs in as tenant B and asserts every tenant-A id returns 0 rows / 403 through the raw Supabase client.

## 11–16. Lifecycles

**Ticket.** `booked → issued → (reissued | void | cancelled | refund_requested → refunded)`. Void allowed only same-day-before-posting; otherwise cancel + refund. Each transition appends a `ticket_transactions` row and its own journal; the ticket row's `status` is a projection of the latest transaction. `supplier_cost = base_supplier_fare + supplier_tax + supplier_fee`; `profit = selling_price − supplier_cost − direct_expenses`; both recomputed in `sp_create_ticket` / `sp_reissue_ticket` from inputs, and any client-supplied `profit`/`supplier_cost` is discarded.

**Visa.** `draft → documents_pending → submitted → processing → (approved|rejected) → passport_received → delivered`, `cancelled` from any pre-delivery state. Invoice may be raised at submitted or approved (org setting). Passport custody in/out timestamps are mandatory transitions.

**Package.** Package `draft → active → expired/archived`; booking `draft → confirmed → travelled → cancelled`. Booking snapshots prices so later package edits never mutate history.

**Invoice.** `draft → posted → (void | cancelled)`. Numbering only at posting, via `next_document_number(org, 'invoice', fy)` with `FOR UPDATE` on `document_sequences` plus the unique index as a second line of defence. Posting writes the AR/revenue journal. Cancellation posts a full reversal + a credit note; the row is never deleted. Balance = `grand_total − allocations − credit_notes + debit_notes`.

**Client payment.** `draft → posted → void`. Posting inserts payment + allocations + journal atomically in `sp_post_client_payment`, locking each target invoice (`SELECT … FOR UPDATE`) before recomputing its balance, so concurrent allocations cannot overdraw an invoice. Unallocated remainder sits in Customer Advances.

**Supplier payment.** Identical mechanics against `supplier_bills`; payable = `bills − allocations − supplier_credit_notes`.

**Refund / reissue accounting.** Refund: `refundable = original_amount − airline_penalty − supplier_fee − agency_cancellation_fee`. Journals: (1) reverse the unearned portion of revenue/AR, (2) recognise retained penalties as revenue, (3) supplier-side payable reduction, (4) cash-out when refund is paid. Reissue: customer charge → AR/Revenue; supplier reissue cost → Cost of Sales/AP; the delta is the new agency profit. Originals are never touched.

## 17. Document architecture

Private bucket `documents`, key `{organization_id}/{entity_type}/{entity_id}/{uuid}-{filename}`. Upload flow: server function validates permission + MIME allow-list (pdf, jpg, png, webp, docx) + size ≤ 10 MB, issues a signed upload URL, then records the `documents` row. Reads always via short-lived signed URLs (5 min). Expiry sweep classifies ≤30 d warning, ≤7 d urgent, past → expired, and emits notifications.

## 18. Audit architecture

`audit_logs` written inside the same transaction as the mutation (by the plpgsql workflow functions, so a rollback drops the log too). Captured: login, ticket create/update/status change, invoice create/post/cancel, payments, supplier payments, expenses, journal posting, refunds, permission changes, settings changes. `old_data`/`new_data` are redacted jsonb (no passwords, no full document bytes). Append-only by policy; no UPDATE/DELETE grant for `authenticated`.

## 19. Reporting architecture

All reports are SQL views/functions with `(org, date_from, date_to, branch, user, client, supplier, airline, service, status)` parameters, executed server-side with keyset pagination; the browser never receives an unbounded result set. Financial reports read exclusively from `journal_entry_lines` so trial balance is debit=credit by construction. Exports: CSV streamed from the server function; XLSX/PDF via pure-JS libs, with a size threshold above which the request is queued as an async job (table `export_jobs`, prepared now, worker later).

## 20. Testing strategy

- Vitest unit: money math, journal builders, Zod schemas, refund/reissue/profit formulas, permission resolution.
- Vitest + RTL: forms (validation errors, disabled states), tables (empty/skeleton/error), dialogs.
- Integration (Vitest against a Supabase test project): each `sp_*` function — happy path, validation failure, permission denial, cross-tenant denial, concurrent invoice numbering, concurrent payment allocation over-allocation, unbalanced journal rejection.
- Playwright E2E: sign-in, ticket sale → invoice → payment → ledger, refund, supplier payment, expense approval, tenant-isolation probe, mobile viewport navigation.
- Invariant suite run in CI: Σdebit=Σcredit per posted journal; invoice grand_total = components; invoice due = total − allocations − credits + debits; supplier payable formula; ticket profit formula; trial-balance totals equal.

## 21. Security threat checklist

Tenant escape via forged `organization_id` (blocked by `WITH CHECK` + server-derived org) · IDOR on ids (org-ownership check per record) · privilege escalation via role table writes (`user.manage` + no self-role edit) · service-role key exposure (server-only module, never imported by components) · storage enumeration (private bucket + signed URLs) · malicious upload (MIME + size + extension validated server-side, no inline HTML rendering) · XSS (no `dangerouslySetInnerHTML`) · SQL injection (parameterised only) · brute force / abuse (rate limit on auth, payment, export, upload endpoints) · negative-amount and rounding attacks (DB checks + numeric) · audit tampering (no UPDATE/DELETE grant) · profit leakage to unauthorised roles (column-level projection in server fns, not CSS hiding) · secrets in logs (structured logger with redaction allow-list).

## 22. Deployment architecture

Lovable Cloud (managed Supabase) + Lovable hosting on Cloudflare Workers. Environments: preview (per-branch) and production. Schema changes only via migrations in `supabase/migrations`, forward-only. Secrets in the platform secret store; client sees only `VITE_SUPABASE_*`. CI gates: lint → tsgo typecheck → Vitest → Playwright smoke → invariant suite. PWA: manifest, offline shell, installable on Android/iOS; the API surface (server functions + RLS) is reusable verbatim by a later Expo client.

## 23. Development roadmap

| Wave | Phases | Deliverable |
|---|---|---|
| 0 | 1–4 | this document, reviewed |
| 1 | 5–9 | migrations (core + accounting + RBAC + RLS), auth, org onboarding, app shell, sidebar, Cmd-K skeleton |
| 2 | 10–11 | clients, passengers, suppliers, airlines (+ tests) |
| 3 | 12–14 | tickets (issue/reissue/void/cancel/refund), visa, packages |
| 4 | 15–18 | invoices, payment allocation, supplier bills/payments, financial accounts |
| 5 | 19–20 | journals, ledgers, trial balance, P&L, balance sheet, expenses/income |
| 6 | 21–25 | documents, reports, dashboard analytics, notifications, audit UI |
| 7 | 26–30 | PWA polish, full test pass, security + performance review, launch prep |

Each wave ships with migrations, server validation, permissions, RLS, UI states, audit logging and tests — per the Definition of Done.
