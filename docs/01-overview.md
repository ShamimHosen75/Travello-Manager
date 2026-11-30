# 1. Product overview

## What it is

Travello Manager is a multi-tenant back-office ERP for travel agencies, ticketing companies, visa
processing firms and tour operators. Every sale (air ticket, visa, package) flows into invoices,
client receivables, supplier bills, supplier payables and a double-entry general ledger, so the
agency always knows true profit, dues and cash position.

North-star metric (from `.lovable/north-star`): **client receipts posted against invoices each
week**. Agencies sell trips and get paid in full for them.

## Who uses it

Each agency is an **organization**. Users join an organization with a **role**. Eight roles are
seeded for every new organization; permissions per role are editable in
_Administration → Roles & Permissions_.

| Role                | Typical work                                          |
| ------------------- | ----------------------------------------------------- |
| Owner               | Everything, including users, settings and accounting  |
| Admin               | Everything except ownership                           |
| Manager             | Sales and approvals, reports                          |
| Accountant          | Invoices, payments, supplier bills, journals, ledgers |
| Ticketing Executive | Bookings, tickets, reissue / void / refund            |
| Visa Executive      | Visa applications and their lifecycle                 |
| Sales Executive     | Clients, quotes, packages                             |
| Viewer              | Read-only                                             |

Permission codes (42) follow `area.action`, e.g. `ticket.create`, `invoice.cancel`,
`accounting.post`, `report.view_profit`, `user.manage`, `settings.manage`.

## Modules and their status

Status is from reading the code on 30 Nov 2026. "Live" means a working screen backed by real
database functions.

| Area           | Module                                                                                    | Status                                                                                           | Route(s)                                       |
| -------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Operations     | Dashboard (KPIs + charts + leads)                                                         | Live                                                                                             | `/dashboard`                                   |
|                | Clients and passengers                                                                    | Live (create; no edit screen yet)                                                                | `/clients`, `/clients/$clientId`               |
|                | Bookings (inquiry, hold, confirm)                                                         | Live, hotel fields added                                                                         | `/bookings`, `/booking-confirmation/$id`       |
|                | Flight and hotel rates (Amadeus)                                                          | Live when Amadeus keys are set                                                                   | `/gds`                                         |
|                | Air tickets + lifecycle                                                                   | Live (issue, reissue, void, cancel, refund)                                                      | `/tickets`, `/tickets/$ticketId`               |
|                | Airlines and standard fares                                                               | Live                                                                                             | `/airlines`, `/airlines/$airlineId`            |
|                | Visa processing + visa ledger                                                             | Live                                                                                             | `/visa`, `/visa/ledger`                        |
|                | Tour packages + lifecycle                                                                 | Live                                                                                             | `/packages`                                    |
| Finance        | Invoices (from sales or manual)                                                           | Live (create, post, void)                                                                        | `/invoices`                                    |
|                | Client payments + allocation                                                              | Live                                                                                             | `/payments`                                    |
|                | Suppliers, bills, payments                                                                | Live                                                                                             | `/suppliers`                                   |
|                | Client / supplier ledgers                                                                 | Live                                                                                             | `/clients/ledger`, `/suppliers/ledger`         |
|                | Chart of accounts, mappings                                                               | Live                                                                                             | `/accounting`                                  |
|                | Cash, bank, mobile-banking accounts                                                       | Live                                                                                             | `/accounts`                                    |
|                | Journals (manual, reverse)                                                                | Live                                                                                             | `/journal`                                     |
|                | General ledger, trial balance                                                             | Live                                                                                             | `/ledger`                                      |
|                | Expenses                                                                                  | **Not built** (menu item disabled)                                                               |                                                |
|                | P&L, balance sheet, reports                                                               | **Not built** (menu item disabled)                                                               |                                                |
| Marketing      | Leads from Meta Lead Ads, WhatsApp                                                        | Live (webhooks), single-tenant routing                                                           | `/marketing/*`                                 |
| Administration | Users, roles, teams                                                                       | Live, but **no invite flow**                                                                     | `/admin/users`, `/admin/roles`, `/admin/teams` |
|                | Integrations                                                                              | Live (connect flags)                                                                             | `/admin/integrations`                          |
|                | API keys and outgoing webhooks                                                            | **UI only**: keys are issued and webhooks saved, but nothing consumes keys or sends webhooks yet | `/admin/api`                                   |
|                | Audit log                                                                                 | Live                                                                                             | `/admin/audit`                                 |
|                | Organization settings                                                                     | Read-only view                                                                                   | `/settings`                                    |
| Not started    | Documents/storage, notifications, quotations, branches UI, multi-currency, password reset |                                                                                                  |                                                |

See [10-audit-report.md](10-audit-report.md) for the gaps that block a paid SaaS launch, and
[06-roadmap.md](06-roadmap.md) for the plan.

## Technology at a glance

| Layer        | Choice                                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| UI           | React 19, TanStack Router (file routes), TanStack Query, shadcn/ui (Radix), Tailwind CSS 4, Recharts, React Hook Form + Zod, Sonner |
| App server   | TanStack Start (SSR + `createServerFn` RPC), Nitro build, Cloudflare Workers runtime on Lovable                                     |
| Data         | Supabase Postgres with RLS; business logic in ~60 PL/pgSQL `SECURITY DEFINER` functions                                             |
| Auth         | Supabase Auth (email + password, Google via Lovable OAuth broker)                                                                   |
| Integrations | Amadeus Self-Service (flights/hotels), Meta Lead Ads webhook, WhatsApp webhook (via Lovable connector)                              |
| Tooling      | Bun, TypeScript strict, ESLint 9 + Prettier, Vitest, GitHub Actions                                                                 |
