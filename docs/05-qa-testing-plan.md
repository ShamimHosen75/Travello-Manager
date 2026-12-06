# 5. QA testing plan

## 5.1 Goals and risk focus

This is financial software. Bugs that silently corrupt the books or leak one agency's data to
another are far worse than visual glitches, so testing effort is weighted by risk:

| Priority | Risk                                                         | Primary defence                       |
| -------- | ------------------------------------------------------------ | ------------------------------------- |
| P0       | Cross-tenant data access (agency A sees or edits B's data)   | Database RLS tests, API tests         |
| P0       | Unbalanced or missing journal entries, wrong dues/payables   | Database function tests (pgTAP / SQL) |
| P0       | Privilege escalation (role does what it should not)          | Permission matrix tests               |
| P1       | Wrong lifecycle transition (refund twice, void after refund) | DB tests + unit tests for UI mirrors  |
| P1       | Auth flows broken (sign up, sign in, onboarding, sign out)   | E2E                                   |
| P2       | Forms, validation messages, list filters, pagination         | Component tests, E2E                  |
| P3       | Layout, dark mode, responsive breakpoints                    | Manual checklist, visual snapshots    |

## 5.2 Test pyramid and tooling

```mermaid
flowchart TB
  e2e["E2E: Playwright<br/>~15 critical journeys"]
  integ["Integration: SQL tests against a real Postgres<br/>RLS, RPCs, journals, permission matrix"]
  comp["Component: Vitest + React Testing Library<br/>dialogs, forms, tables"]
  unit["Unit: Vitest<br/>pure helpers in src/lib"]
  e2e --- integ --- comp --- unit
```

| Level       | Tool                                                                               | Location            | Runs in CI              |
| ----------- | ---------------------------------------------------------------------------------- | ------------------- | ----------------------- |
| Static      | ESLint, Prettier, `tsc --noEmit` (strict)                                          | whole repo          | yes                     |
| Unit        | Vitest                                                                             | `src/**/*.test.ts`  | yes (started: 11 tests) |
| Component   | Vitest + `@testing-library/react` + jsdom                                          | `src/**/*.test.tsx` | to add                  |
| Database    | psql scripts today; pgTAP later                                                    | `tests/db/`         | yes (started)           |
| E2E         | Playwright against a seeded Supabase (local `supabase start` or a staging project) | `e2e/`              | to add                  |
| Performance | k6 or Artillery on list RPCs and views                                             | `perf/`             | nightly, later          |
| Security    | Supabase advisors, `bun audit`, OWASP ZAP baseline on staging                      | n/a                 | weekly, later           |

## 5.3 Unit tests (Vitest)

Already in place: lifecycle allowed-action maps, `matchFare`, `percentChange`, `can`,
`localDateISO`. Next to add:

- `money()` formatting, including string input and negative values.
- `groupLeads`, `leadsBySource` (marketing aggregation).
- `entryTotal`, `sourceLabel` (journal display).
- Status-to-badge variant maps for every module.
- GDS response mappers in `gds.server.ts` (`isoDurationToMinutes`, offer mapping) with recorded
  Amadeus fixtures.
- Webhook payload parsing (`field()` in Meta handler) with sample payloads.

## 5.4 Database and integration tests

The database is where the business rules live, so this layer gives the most value per test.
`tests/db/run.sh` builds a fresh database from every migration on plain Postgres (with a small
Supabase stub) and compares the output of `tests/db/rls_test.sql` with `expected.txt`.

Planned suites (convert to pgTAP when the count grows):

1. **Tenant isolation**: for every table and view, user B gets zero rows from org A; every RPC
   called by B with A's `organization_id` raises.
2. **Permission matrix**: for each seeded role and each permission code, the corresponding RPC
   succeeds or raises exactly as the matrix in
   [architecture/02-accounting-and-lifecycles.md](architecture/02-accounting-and-lifecycles.md) says.
3. **Journal integrity**: after each RPC, `sum(debit) = sum(credit)` per entry; entry links back
   to its source; reversal creates a mirror entry and never deletes.
4. **Lifecycles**: every allowed transition succeeds; every disallowed one raises; refund cannot
   exceed paid amount; void after refund is rejected.
5. **Settlement**: allocating one payment across many invoices updates `payment_status`
   correctly; over-allocation is rejected; concurrent allocations (two sessions) cannot
   over-allocate (row locking).
6. **Numbering**: `next_document_number` produces gap-free, unique numbers per org and period
   under concurrency.
7. **Dashboard figures**: `dashboard_kpis` equals sums computed directly from journal lines.
8. **Write-path lockdown**: direct INSERT/UPDATE on financial tables is denied (already covered).

## 5.5 End-to-end tests (Playwright)

Run against a disposable Supabase stack seeded with two organizations. Critical journeys:

| #   | Journey                                                                                      |
| --- | -------------------------------------------------------------------------------------------- |
| 1   | Sign up → confirm → onboarding creates agency → dashboard shows zero KPIs                    |
| 2   | Sign in, sign out, deep link while signed out redirects to `/auth`                           |
| 3   | Signed-in user with no agency opening `/tickets` is redirected to onboarding                 |
| 4   | Create client with opening balance → client ledger shows the balance                         |
| 5   | Booking: inquiry → hold → confirm → issue ticket → booking shows "ticketed"                  |
| 6   | Ticket: issue → reissue with fare difference → refund request → refund; profit trail correct |
| 7   | Invoice from sales (tickets + visa) → post → client due increases                            |
| 8   | Client payment allocated across two invoices → both settle; cash account balance up          |
| 9   | Supplier bill from tickets → post → supplier payment → payable zero                          |
| 10  | Manual journal (balanced) posts; unbalanced journal is rejected; reverse journal works       |
| 11  | Trial balance totals match (debits = credits)                                                |
| 12  | Viewer role cannot see create buttons and direct RPC attempts fail                           |
| 13  | Role edit: remove `ticket.refund` from a role → refund action disappears and RPC rejects     |
| 14  | Flight search shows "not connected" without Amadeus keys, results with test keys             |
| 15  | Mobile viewport (390×844): sidebar sheet, tables scroll, dialogs fit                         |

## 5.6 Manual regression checklist (before each release)

**Auth and onboarding**

- [ ] Email sign-up, confirmation email arrives, link signs in
- [ ] Google sign-in works on the production domain
- [ ] Sign-out clears data (no previous user's data after signing in as someone else)

**Sales**

- [ ] Create client, passenger, airline, supplier
- [ ] Each ticket action (issue, reissue, void, cancel, refund request, refund) on a test ticket
- [ ] Visa: create, submit, approve/reject, refund
- [ ] Package: create, confirm, complete, cancel, refund
- [ ] Booking confirmation page shows flight, hotel and ticket link

**Finance**

- [ ] Invoice from sales, post, void; void reverses the journal
- [ ] Payment allocation partial and full; ledgers update
- [ ] Supplier bill and payment; supplier ledger correct
- [ ] Trial balance balances; dashboard KPIs match ledger totals for the month

**Administration**

- [ ] Change a member's role and branch; deactivate a member (they lose access on next request)
- [ ] Create custom role, toggle permissions, verify effect
- [ ] Audit log shows each of the above

**Cross-cutting**

- [ ] Light and dark theme on main pages
- [ ] Mobile (iPhone and Android Chrome), tablet, desktop
- [ ] Dates default to today in Asia/Dhaka after midnight local time
- [ ] No console errors on main pages

## 5.7 Test data and environments

| Environment | Database                              | Purpose                             |
| ----------- | ------------------------------------- | ----------------------------------- |
| Local       | `supabase start` (Docker) or Postgres | Developer runs, DB tests            |
| CI          | Postgres 16 service container         | Migrations + RLS checks on every PR |
| Staging     | Separate Supabase project             | E2E, manual QA, Amadeus test API    |
| Production  | Production Supabase project           | Smoke checks only, never test data  |

Seed script (to add): two orgs, one user per seeded role per org, sample masters, and a month of
transactions, so dashboards and ledgers have realistic numbers.

## 5.8 Entry and exit criteria

- A pull request merges only when lint, type check, unit tests, build and database checks pass.
- A release ships only when all P0/P1 automated suites pass and the manual checklist is signed
  off on staging.
- Any production bug gets a regression test at the lowest level that reproduces it.

## 5.9 Defect severity

| Severity | Definition                                    | Response                    |
| -------- | --------------------------------------------- | --------------------------- |
| S1       | Data leak, wrong money, outage                | Hotfix same day             |
| S2       | Feature broken with no workaround             | Next release, within 3 days |
| S3       | Feature broken with workaround, wrong message | Planned sprint              |
| S4       | Cosmetic                                      | Backlog                     |
