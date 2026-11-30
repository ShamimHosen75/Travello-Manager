# 4. Data model

42 tables, 11 views and about 60 PL/pgSQL functions, all in the `public` schema. Every business
table carries `organization_id` and has Row Level Security enabled. Money columns are `numeric`.

## 4.1 Entity relationship diagram

The diagram is split in three for readability. Foreign keys to `organizations` (present on every
table) are drawn only in the first one.

### Tenancy, identity and access

```mermaid
erDiagram
  organizations ||--o{ branches : has
  organizations ||--o{ org_members : has
  organizations ||--o{ roles : defines
  organizations ||--o{ teams : has
  organizations ||--o{ document_sequences : numbers
  organizations ||--o{ audit_logs : records
  organizations ||--o{ integrations : connects
  organizations ||--o{ api_keys : issues
  organizations ||--o{ webhooks : sends
  profiles ||--o{ org_members : "is (auth.users.id)"
  roles ||--o{ org_members : grants
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : "code"
  branches ||--o{ org_members : "works at"
  teams ||--o{ team_members : has

  organizations {
    uuid id PK
    text name
    char base_currency
    text timezone
    int fy_start_month
    text invoice_prefix
    jsonb tax_settings
    text status
  }
  org_members {
    uuid id PK
    uuid organization_id FK
    uuid user_id FK
    uuid role_id FK
    uuid branch_id FK
    bool is_active
  }
  roles {
    uuid id PK
    uuid organization_id FK
    text slug
    bool is_system
  }
  permissions {
    text code PK
    text category
  }
  audit_logs {
    uuid id PK
    uuid organization_id FK
    uuid user_id
    text action
    text entity_type
    uuid entity_id
    jsonb old_data
    jsonb new_data
  }
```

### Sales operations

```mermaid
erDiagram
  clients ||--o{ passengers : has
  clients ||--o{ bookings : places
  clients ||--o{ tickets : buys
  clients ||--o{ visa_applications : applies
  clients ||--o{ packages : books
  passengers ||--o{ tickets : flies
  passengers ||--o{ visa_applications : "for"
  airlines ||--o{ airline_fares : publishes
  airlines ||--o{ tickets : operates
  suppliers ||--o{ tickets : supplies
  suppliers ||--o{ visa_applications : processes
  suppliers ||--o{ packages : supplies
  bookings ||--o{ booking_transactions : history
  bookings ||--o| tickets : "issued as"
  tickets ||--o{ ticket_transactions : lifecycle
  visa_applications ||--o{ visa_transactions : lifecycle
  packages ||--o{ package_transactions : lifecycle
  marketing_leads }o--o| clients : "converts to"

  clients {
    uuid id PK
    text client_code
    enum type "individual|corporate|agent|sub_agent"
    numeric opening_balance
    numeric credit_limit
  }
  bookings {
    uuid id PK
    text booking_no
    enum status "inquiry|held|confirmed|ticketed|expired|cancelled"
    text pnr
    numeric quoted_fare
    text hotel_name
    date hotel_check_in
  }
  tickets {
    uuid id PK
    text ticket_no
    text pnr
    enum status "booked|issued|reissued|void|cancelled|refund_requested|refunded"
    numeric supplier_cost
    numeric selling_price
    numeric profit "derived by trigger"
    uuid invoice_id
    uuid supplier_bill_id
  }
  visa_applications {
    uuid id PK
    text application_no
    text country
    enum status
    numeric selling_price
    numeric supplier_cost
  }
  packages {
    uuid id PK
    text booking_no
    numeric hotel_cost
    numeric transport_cost
    numeric selling_price
  }
```

### Finance and accounting

```mermaid
erDiagram
  clients ||--o{ invoices : billed
  invoices ||--o{ invoice_items : lines
  invoice_items }o--o| tickets : "ref_table/ref_id"
  clients ||--o{ client_payments : pays
  client_payments ||--o{ payment_allocations : allocates
  invoices ||--o{ payment_allocations : settled_by
  suppliers ||--o{ supplier_bills : bills
  supplier_bills ||--o{ supplier_bill_items : lines
  suppliers ||--o{ supplier_payments : paid
  supplier_payments ||--o{ supplier_payment_allocations : allocates
  supplier_bills ||--o{ supplier_payment_allocations : settled_by
  accounts ||--o{ accounts : parent
  accounts ||--o{ journal_entry_lines : posted_to
  accounts ||--o{ account_mappings : "mapped as"
  accounts ||--o{ financial_accounts : "cash/bank/mobile"
  journal_entries ||--|{ journal_entry_lines : "balanced lines"
  invoices |o--o| journal_entries : posts
  client_payments |o--o| journal_entries : posts
  supplier_bills |o--o| journal_entries : posts
  supplier_payments |o--o| journal_entries : posts
  financial_accounts ||--o{ client_payments : receives
  financial_accounts ||--o{ supplier_payments : pays_from

  invoices {
    uuid id PK
    text invoice_no
    enum status "draft|posted|void|cancelled"
    enum payment_status "unpaid|partial|paid"
    numeric grand_total
    uuid journal_entry_id
    uuid reversal_entry_id
  }
  journal_entries {
    uuid id PK
    text entry_no
    date entry_date
    text source_type
    uuid source_id
    uuid reversed_by_entry_id
  }
  journal_entry_lines {
    uuid id PK
    uuid entry_id FK
    uuid account_id FK
    numeric debit
    numeric credit
    text party_type
    uuid party_id
  }
  accounts {
    uuid id PK
    text code
    enum type "asset|liability|equity|revenue|cost_of_sales|expense"
    bool is_system
  }
```

## 4.2 Views

All views use `security_invoker = on`, so RLS of the caller applies.

| View                                              | Purpose                                    |
| ------------------------------------------------- | ------------------------------------------ |
| `v_trial_balance`, `v_journal_lines`              | General ledger and trial balance           |
| `v_invoice_balances`, `v_client_receivables`      | Invoice settlement and client dues         |
| `v_supplier_bill_balances`, `v_supplier_payables` | Bill settlement and supplier payables      |
| `v_client_ledger`, `v_client_statement`           | Client ledger list and running statement   |
| `v_supplier_ledger`, `v_supplier_statement`       | Supplier ledger list and running statement |
| `v_visa_ledger`                                   | Visa money trail                           |

## 4.3 RPC catalog

All are `SECURITY DEFINER`, `set search_path = public`, revoked from `anon` and granted to
`authenticated`. Each checks `has_permission(auth.uid(), _org, code)`.

| Group          | Functions                                                                                                                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Organization   | `create_organization`, `seed_org_defaults` (internal), `current_org_ids`, `has_permission`, `next_document_number` (internal)                                                                                                                                               |
| Masters        | `create_client`, `create_supplier`, `create_airline`, `upsert_airline_fare`                                                                                                                                                                                                 |
| Sales          | `create_booking`, `create_booking_with_hotel`, `booking_lifecycle_action`, `issue_ticket_from_booking`, `create_ticket`, `create_ticket_quick`, `ticket_lifecycle_action`, `create_visa_application`, `visa_lifecycle_action`, `create_package`, `package_lifecycle_action` |
| Receivables    | `create_invoice`, `create_invoice_from_sales`, `post_invoice`, `void_invoice`, `create_client_payment`, `recompute_invoice_payment_status` (internal)                                                                                                                       |
| Payables       | `create_supplier_bill`, `create_supplier_bill_from_tickets`, `..._from_visas`, `..._from_packages`, `post_supplier_bill`, `void_supplier_bill`, `create_supplier_payment`, `recompute_bill_payment_status` (internal)                                                       |
| Accounting     | `post_journal`, `reverse_journal`, `create_manual_journal`, `create_account`, `update_account`, `set_account_mapping`, `mapped_account`, `account_id_by_code`, `create_financial_account`, `update_financial_account`                                                       |
| Reporting      | `dashboard_kpis`, `dashboard_charts`                                                                                                                                                                                                                                        |
| Administration | `create_role`, `set_role_permissions`, `set_member_role`, `set_member_active`, `set_member_branch`, `create_api_key`, `revoke_api_key`                                                                                                                                      |
| Triggers       | `tickets_derive`, `visa_derive`, `packages_derive` (profit), `passenger_client_same_org`, `airline_fare_org_guard`, `touch_updated_at`                                                                                                                                      |

## 4.4 Row Level Security model

```mermaid
flowchart LR
  req[Request with user JWT] --> rls{RLS policy}
  rls -->|SELECT| sel["organization_id in current_org_ids()<br/>and has_permission(uid, org, 'x.view')"]
  rls -->|INSERT/UPDATE on financial tables| deny[No policy: denied]
  rls -->|INSERT/UPDATE on simple tables<br/>passengers, teams, webhooks, leads, ...| ok["same-org + permission check"]
  rpc["supabase.rpc(...)"] --> sd["SECURITY DEFINER function<br/>runs as table owner, bypasses RLS"] --> chk["explicit has_permission + same-org checks"] --> write[(write rows + journal + audit)]
```

- `current_org_ids()` returns the organizations where the caller has an active membership.
- `has_permission(user, org, code)` joins `org_members` and `role_permissions`. After migration
  `0002` it only answers for the calling user.
- Since migration `0002_restrict_direct_financial_writes`, financial and audited tables
  (tickets, transactions, visa applications, bookings, clients, suppliers, accounts, financial
  accounts, account mappings, audit logs) accept writes only through RPCs, matching invoices,
  payments, packages and journals which were RPC-only from the start.
- `tests/db/rls_test.sql` asserts tenant isolation and these write rules on every CI run.

## 4.5 Migrations

| Folder                | Files | Notes                                                                                                                                            |
| --------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `supabase/migrations` | 21    | Sep 2026, original schema. Timestamped names                                                                                                     |
| `drizzle/migrations`  | 4     | Nov 2026 onwards. `0000` booking hotel fields, `0001` permission catalog read scope, `0002` write-path hardening, `0003` API key search_path fix |

Apply `supabase/` first, then `drizzle/` in numeric order. When moving to your own Supabase
project, consolidate both into the Supabase CLI layout (see
[09-supabase-migration.md](09-supabase-migration.md)).
