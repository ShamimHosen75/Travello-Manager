# Database ERD, table specification, indexing

## 4. ERD (textual)

```text
organizations 1─* branches
organizations 1─* org_members *─1 auth.users
org_members  *─* roles ─* role_permissions ─* permissions
organizations 1─* clients 1─* passengers
organizations 1─* suppliers, airlines
clients 1─* tickets *─1 suppliers / airlines / passengers
tickets 1─* ticket_transactions (issue|reissue|void|cancel|refund)
clients 1─* visa_applications *─1 suppliers, passengers
packages 1─* package_bookings *─1 clients
invoices 1─* invoice_items ─(polymorphic ref)→ tickets|visa|package_bookings|other
invoices 1─* payment_allocations *─1 payments *─1 financial_accounts
suppliers 1─* supplier_bills 1─* supplier_bill_items
supplier_bills 1─* supplier_payment_allocations *─1 supplier_payments
accounts 1─* journal_entry_lines *─1 journal_entries
financial_accounts 1─1 accounts (GL mapping)
expenses/incomes *─1 expense_categories, financial_accounts
documents ─(entity_type, entity_id)→ any
audit_logs, notifications, approvals ─ org-scoped
```

## 5. Table specification (essentials; full DDL lands in Phase 5 migrations)

Common columns on every tenant table: `id uuid pk default gen_random_uuid()`, `organization_id uuid not null references organizations`, `branch_id uuid null references branches`, `created_by uuid`, `updated_by uuid`, `created_at timestamptz not null default now()`, `updated_at timestamptz`.

**organizations** — name, legal_name, logo_path, phone, email, website, address, country, base_currency char(3), timezone text default 'Asia/Dhaka', invoice_prefix, fy_start_month int check 1..12, tax_settings jsonb, status.

**org_members** — (organization_id, user_id) unique, role_id, is_active. Tenancy anchor for RLS.

**roles / permissions / role_permissions** — roles are per-org (`is_system` for the 8 seeded ones); permissions are global codes (`ticket.create`, …).

**clients** — client_code (unique per org), type enum(individual|corporate|agent|sub_agent), name, company, phone, phone_alt, email, address, country, nid, passport_no, opening_balance numeric(18,2) default 0, credit_limit numeric(18,2), notes, status. Unique `(organization_id, client_code)`.

**passengers** — client_id, title, full_name, dob, gender, nationality, passport_no, passport_issue, passport_expiry. Index on `(organization_id, passport_expiry)` for expiry alerts.

**suppliers** — supplier_code unique per org, type enum(airline|gds|visa|hotel|tour_operator|transport|other), contact_person, opening_balance, credit_limit, status.

**airlines** — iata_code, name, country. `(organization_id, iata_code)` unique.

**tickets** — ticket_no, pnr, client_id, passenger_id, airline_id, supplier_id, gds, issue_date, departure_date, return_date, origin, destination, trip_type enum(oneway|round|multicity), base_fare, tax, ait, supplier_charges, supplier_cost (generated/derived server-side), service_charge, markup, discount, selling_price, direct_expense, profit, currency, exchange_rate, base_amount, status enum(booked|issued|reissued|void|cancelled|refund_requested|refunded), payment_status, remarks. Checks: all money ≥ 0; unique `(organization_id, ticket_no)` where ticket_no not null.

**ticket_transactions** — ticket_id, txn_type, txn_date, fare_difference, airline_penalty, supplier_fee, agency_service_charge, customer_charge, supplier_cost_delta, profit_delta, refundable_amount, refund_paid, status, journal_entry_id, payload jsonb. **Append-only** (no UPDATE/DELETE policy).

**visa_applications** — client_id, passenger_id, country, visa_type, supplier_id, submitted_at, expected_at, embassy_fee, supplier_cost, service_charge, selling_price, profit, status enum(draft|documents_pending|submitted|processing|approved|rejected|passport_received|delivered|cancelled), passport_received_at, passport_returned_at, notes. Child: `visa_checklist_items(visa_id, label, is_required, is_done, document_id)`.

**packages** / **package_bookings** — as specified; booking stores adult/child/infant counts + unit prices snapshot, total_cost, selling_amount, discount, profit, status.

**invoices** — invoice_no (unique per org), client_id, invoice_date, due_date, subtotal, discount, tax, service_charge, grand_total, status enum(draft|posted|void|cancelled), payment_status enum(unpaid|partial|paid) (**derived, refreshed by trigger from allocations**), notes, posted_at, journal_entry_id.

**invoice_items** — invoice_id, item_type enum(ticket|visa|package|hotel|transport|other), ref_table, ref_id, description, qty, unit_price, cost, discount, total, profit.

**payments** — payment_no, client_id, amount, paid_at, financial_account_id, method enum(cash|bank|mobile|card|cheque|gateway), reference, receiver, notes, status(draft|posted|void), journal_entry_id.
**payment_allocations** — payment_id, invoice_id, amount. Check amount > 0; trigger asserts Σ per payment ≤ payment.amount and Σ per invoice ≤ invoice.grand_total − credits.

**supplier_bills / supplier_bill_items / supplier_payments / supplier_payment_allocations** — mirror of the receivable side.
**credit_notes / debit_notes** — org, party, invoice_id nullable, amount, reason, journal_entry_id.

**accounts** — code, name, type enum(asset|liability|equity|revenue|cost_of_sales|expense), parent_id, is_system, currency, is_active. Unique `(organization_id, code)`.
**journal_entries** — entry_no, entry_date, memo, source_type, source_id, status enum(draft|posted|reversed), reversed_by_entry_id, posted_at, posted_by.
**journal_entry_lines** — entry_id, account_id, debit numeric(18,2) default 0, credit numeric(18,2) default 0, party_type/party_id (subledger), memo. Checks: `debit >= 0`, `credit >= 0`, `(debit = 0) <> (credit = 0)`. Deferred constraint trigger on posting: Σdebit = Σcredit and entry has ≥ 2 lines.

**financial_accounts** — name, kind enum(cash|bank|mobile), account_id (GL link), bank_name, account_no, is_active. No balance column — balance is a view over journal lines.

**expense_categories / income_categories**, **expenses / incomes** — category, amount, date, financial_account_id, description, reference, document_id, created_by, approved_by, status(draft|pending_approval|approved|rejected|posted|void).

**document_sequences** — (organization_id, doc_type, period) unique, next_value bigint. Consumed via `SELECT … FOR UPDATE` inside the numbering function.

**documents** — entity_type, entity_id, category, filename, storage_path, mime_type, size_bytes, uploaded_by, expires_at.
**audit_logs** — organization_id, user_id, action, entity_type, entity_id, old_data jsonb, new_data jsonb, ip, created_at. INSERT-only for app roles.
**notifications** — user_id nullable (org-wide when null), type, title, body, entity ref, severity, read_at, channel_state jsonb (prepared for email/SMS/WhatsApp).
**approvals** — entity_type, entity_id, requested_by, approver_id, threshold_rule, state, decided_at, comment.

## 6. Relationship analysis / integrity notes

- Polymorphic links (`invoice_items.ref_*`, `documents.entity_*`) cannot use FKs; integrity is enforced by the service layer + a validation trigger per allowed table, and by always writing them inside the same transaction as their parent.
- `payment_status` on invoices and all party balances are **derived**. Views: `v_invoice_balances`, `v_client_dues`, `v_supplier_payables`, `v_financial_account_balances`, `v_trial_balance`.
- Deleting a client/supplier with financial history is blocked by FK `ON DELETE RESTRICT`; soft-deactivate via `status`.

## 7. Indexing plan (with rationale)

High-volume tables: tickets, invoices, payments, journal_entry_lines, audit_logs.

| Index | Why |
|---|---|
| `tickets (organization_id, issue_date desc)` | default list + date-range reports; leading tenant key matches RLS predicate |
| `tickets (organization_id, client_id)`, `(organization_id, supplier_id)`, `(organization_id, airline_id)` | profile tabs and sales-by-X reports |
| `tickets (organization_id, status)` partial `where status <> 'issued'` | small working sets (refund/void queues) without bloating the hot path |
| unique `tickets (organization_id, ticket_no)`, index `(organization_id, pnr)` | lookup + duplicate prevention |
| unique `invoices (organization_id, invoice_no)` | concurrency guard, backs the numbering function |
| `invoices (organization_id, status, due_date)` | overdue/AR aging |
| `payment_allocations (invoice_id)`, `(payment_id)` | balance aggregation |
| `journal_entry_lines (account_id, entry_id)` + `journal_entries (organization_id, entry_date, status)` | ledgers, trial balance, cash/bank books |
| `journal_entry_lines (party_type, party_id)` | client/supplier subledgers |
| `passengers (organization_id, passport_expiry)`, `documents (organization_id, expires_at)` | expiry notification sweeps |
| `audit_logs (organization_id, created_at desc)`, `(entity_type, entity_id)` | audit browsing; BRIN candidate once > 50M rows |
| GIN trigram on `clients.name`, `clients.phone`, `passengers.full_name`, `passengers.passport_no` | global search / Cmd-K |

Deliberately **not** indexed: descriptive/notes columns, low-selectivity booleans, every FK on low-volume config tables.
