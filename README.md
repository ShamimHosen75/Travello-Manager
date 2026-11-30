# Travello Manager

You are acting as a Principal Software Architect, Senior Full-Stack Engineer, Database Architect, QA Engineer, Security Engineer and SaaS Product Engineer.

We are building an enterprise-grade Travel Agency Management ERP/SaaS platform temporarily named:

Travello-Manager

The application must be production-ready, scalable, secure, multi-tenant-ready and suitable for travel agencies, ticketing companies, visa processing organizations and tour operators.

Do not treat this as a simple dashboard CRUD project.

The software contains financial transactions and therefore accounting integrity, data consistency, auditability, tenant isolation and transaction safety are critical.

⸻

TECHNOLOGY STACK

Use:

* Next.js latest stable version using App Router

* React

* TypeScript with strict mode

* Tailwind CSS

* shadcn/ui

* Supabase

* PostgreSQL

* Supabase Auth

* Supabase Storage

* Supabase Row Level Security

* React Hook Form

* Zod

* TanStack Query where appropriate

* Zustand only where global client state is genuinely necessary

* Recharts for dashboards

* Vitest

* React Testing Library

* Playwright

* Vercel deployment

The application must be completely responsive.

Initially build it as a responsive PWA so that it works well on:

* Desktop

* Laptop

* Tablet

* Android

* iPhone

The architecture should allow a future Expo/React Native mobile application to reuse the same backend.

⸻

ARCHITECTURAL PRINCIPLES

Follow:

* Clean Architecture principles where practical

* Feature-based modular structure

* SOLID principles

* Separation of concerns

* Reusable components

* Strong TypeScript typing

* Server-side validation

* Database constraints

* Transaction safety

* Secure authorization

* Row-level tenant isolation

* Immutable financial history

* Explicit audit logging

Never implement important financial business rules only in UI code.

Critical business logic must run server-side or inside PostgreSQL functions where transaction integrity requires it.

⸻

MULTI-TENANT ARCHITECTURE

Design the application as multi-tenant-ready from day one.

Every business entity must belong to an organization using:

organization_id

Relevant records may also contain:

branch_id

A user must never be able to access another organization’s records.

Implement Supabase Row Level Security for tenant isolation.

Never rely only on frontend filtering.

⸻

ORGANIZATION MODULE

Create support for:

* organization/business name

* legal name

* logo

* phone

* email

* website

* address

* country

* currency

* timezone

* invoice prefix

* invoice numbering

* financial year configuration

* tax configuration

Prepare architecture for multiple branches.

⸻

CORE APPLICATION MODULES

Implement the following modules.

1. Dashboard

2. Clients

3. Passengers

4. Suppliers

5. Airlines

6. Ticket Management

7. Ticket Reissue

8. Ticket Cancellation

9. Ticket Refund

10. Visa Management

11. Package Management

12. Package Booking

13. Invoice Management

14. Client Payments

15. Client Due

16. Supplier Bills

17. Supplier Payments

18. Supplier Payables

19. Income

20. Expenses

21. Financial Accounts

22. Cash Management

23. Bank Management

24. Mobile Banking

25. Account Transfers

26. Accounting

27. General Ledger

28. Client Ledger

29. Supplier Ledger

30. Trial Balance

31. Profit & Loss

32. Balance Sheet

33. Reports

34. Documents

35. Notifications

36. Users

37. Roles

38. Permissions

39. Audit Logs

40. Organization Settings

⸻

SIDEBAR

Create an enterprise dashboard sidebar containing approximately:

Dashboard

Sales

* Tickets

* Visa

* Packages

* Other Sales

* Quotations

Clients

Suppliers

Invoices

Payments

Expenses

Accounting

* Accounts

* Transactions

* Journals

* Ledgers

* Cash Book

* Bank Book

* Trial Balance

* Profit & Loss

* Balance Sheet

Reports

Documents

Users & Roles

Settings

The UI should be clean, modern, premium and appropriate for enterprise travel businesses.

Do not clone proprietary branding.

Use the reference concept only for general UX inspiration.

⸻

DASHBOARD

Dashboard should include KPI cards:

* Total Sales

* Total Collection

* Total Due

* Total Profit

* Supplier Purchase

* Supplier Paid

* Supplier Payable

* Total Expenses

* Cash Balance

* Bank Balance

* Mobile Banking Balance

Where appropriate show:

* percentage change

* previous period comparison

Include charts:

* Sales Overview

* Profit Overview

* Sales by Service

* Monthly Sales

* Monthly Profit

Include tables/widgets:

* Top Airlines

* Top Suppliers

* Top Clients

* Recent Sales

* Recent Payments

* Upcoming Travel

* Outstanding Client Due

* Supplier Payables

* Passport Expiry

* Visa Deadline

⸻

CLIENT MANAGEMENT

Clients may be:

* Individual

* Corporate

* Agent

* Sub-Agent

Track:

* client code

* name

* company

* phone

* secondary phone

* email

* address

* country

* NID

* passport where applicable

* opening balance

* credit limit

* notes

* status

Client profile tabs:

* Overview

* Tickets

* Visa

* Packages

* Invoices

* Payments

* Ledger

* Documents

* Notes

Show:

* Total Sales

* Total Paid

* Total Due

* Total Profit

⸻

PASSENGER MANAGEMENT

A client may have multiple passengers.

Track passenger:

* full legal name

* title

* date of birth

* gender

* nationality

* passport number

* passport issue date

* passport expiry

* passport document

* visa documents

⸻

SUPPLIER MANAGEMENT

Supplier types:

* Airline

* GDS

* Visa Supplier

* Hotel

* Tour Operator

* Transport

* Other

Track supplier:

* code

* name

* company

* type

* phone

* email

* contact person

* address

* opening balance

* credit limit

* notes

* status

Supplier profile should show:

* purchases

* payments

* payable

* ledger

* related services

⸻

TICKET MANAGEMENT

Ticket fields should include:

* ticket number

* PNR

* client

* passenger

* airline

* supplier

* GDS

* issue date

* departure date

* return date

* origin

* destination

* trip type

* base fare

* tax

* AIT

* supplier charges

* supplier cost

* service charge

* markup

* discount

* selling price

* direct expense

* profit

* currency

* status

* payment status

* remarks

Statuses:

* Booked

* Issued

* Reissued

* Void

* Cancelled

* Refund Requested

* Refunded

Never overwrite ticket transaction history during reissue or refund.

Maintain ticket transaction history.

⸻

TICKET PROFIT

Calculate:

supplier_cost =

base_supplier_fare

* supplier_tax

* supplier_fee

ticket_profit =

selling_price

* supplier_cost

* direct_expenses

Profit values must be calculated server-side.

Do not trust values submitted by the client.

⸻

REISSUE

Represent reissue as a transaction attached to the original ticket.

Track:

* fare difference

* airline penalty

* supplier fee

* agency service charge

* customer charge

* supplier reissue cost

* agency profit

Never destroy the original ticket history.

⸻

REFUND

Track:

* original selling price

* airline cancellation penalty

* supplier cancellation fee

* agency cancellation fee

* refundable amount

* refund paid

* refund status

Refund calculation:

refundable_amount =

original_amount

* airline_penalty

* supplier_fee

* agency_cancellation_fee

Represent financial changes through adjustment/reversal transactions.

Do not delete original financial entries.

⸻

VISA MANAGEMENT

Visa application should support:

* client

* passenger

* destination country

* visa type

* supplier

* submission date

* expected completion

* embassy fee

* supplier cost

* service charge

* selling price

* profit

* application status

* passport received

* passport returned

* notes

Statuses:

* Draft

* Documents Pending

* Submitted

* Processing

* Approved

* Rejected

* Passport Received

* Delivered

* Cancelled

Support visa document checklist and uploaded files.

⸻

PACKAGE MANAGEMENT

Track:

* package title

* destination

* days

* nights

* description

* inclusions

* exclusions

* hotels

* transportation

* cost

* selling price

* adult price

* child price

* infant price

* validity period

* status

Bookings must support:

* client

* passengers

* travel date

* adult count

* child count

* infant count

* total cost

* selling amount

* discount

* profit

* booking status

⸻

INVOICE MANAGEMENT

Invoice:

* invoice number

* client

* date

* due date

* subtotal

* discount

* tax

* service charge

* grand total

* paid amount

* due amount

* status

* payment status

* notes

Invoice items must be separate records.

Invoice item types:

* Ticket

* Visa

* Package

* Hotel

* Transport

* Other

Each invoice item should support:

* description

* quantity

* unit price

* cost

* discount

* total

* profit

* reference to service entity

⸻

INVOICE NUMBERING

Use a safe atomic sequence.

Example:

TM-INV-2026-000001

Never use record count + 1 as the numbering algorithm.

Prevent duplicate invoice numbers during concurrent requests.

⸻

CLIENT DUE

Never rely on an editable manual due field as the source of truth.

Calculate invoice balance from financial records.

Invoice Balance:

grand_total

* allocated_payments

* credit_notes

* debit_notes

Client total due:

SUM(open invoice balances)

⸻

CLIENT PAYMENT

Support:

* Cash

* Bank

* Mobile Banking

* Card

* Cheque

* Online Gateway

Track:

* payment number

* client

* amount

* date

* financial account

* method

* reference

* notes

* receiver

Implement payment allocation.

One payment may settle multiple invoices.

Use:

payments

payment_allocations

Do not couple every payment permanently to exactly one invoice.

⸻

SUPPLIER BILLING

Implement:

supplier_bills

supplier_bill_items

supplier_payments

Supplier payable:

total_supplier_bills

* allocated_supplier_payments

* supplier_credit_notes

Support partial payments.

⸻

INCOME AND EXPENSE

Create customizable categories.

Expense examples:

* Office Rent

* Salary

* Utilities

* Internet

* Advertising

* Transportation

* Stationery

* Commission

* Bank Charge

* Other

Track:

* category

* amount

* date

* payment account

* description

* reference

* attachment

* creator

* approver where applicable

⸻

ACCOUNTING

Implement proper double-entry accounting.

Core tables:

accounts

journal_entries

journal_entry_lines

Invariant:

SUM(debit) MUST equal SUM(credit)

for every posted journal entry.

Do not permit unbalanced journal posting.

⸻

CHART OF ACCOUNTS

Design a standard configurable chart of accounts.

At minimum:

Assets

* Cash

* Bank

* Mobile Banking

* Accounts Receivable

Liabilities

* Accounts Payable

Equity

Revenue

* Ticket Revenue

* Visa Revenue

* Package Revenue

* Other Revenue

Cost of Sales

Expenses

Allow organizations to create additional accounts.

⸻

ACCOUNTING EVENTS

Customer Invoice:

Debit Accounts Receivable

Credit Revenue

Supplier Cost:

Debit Cost of Sales

Credit Accounts Payable

Customer Payment:

Debit Cash/Bank/Mobile Account

Credit Accounts Receivable

Supplier Payment:

Debit Accounts Payable

Credit Cash/Bank/Mobile Account

Expense:

Debit Expense Account

Credit Cash/Bank/Mobile Account

Account Transfer:

Debit Destination Account

Credit Source Account

Never update accounting balances directly.

Balances must originate from journal movements.

⸻

FINANCIAL ACCOUNTS

Support:

* Cash

* Bank

* Mobile Banking

Example:

* Office Cash

* City Bank

* BRAC Bank

* DBBL

* bKash

* Nagad

* Rocket

Track opening balance through accounting entry.

Do not mutate a balance column as the financial source of truth.

⸻

LEDGERS

Implement:

* General Ledger

* Client Ledger

* Supplier Ledger

* Cash Book

* Bank Book

* Mobile Banking Ledger

Each report should show:

* date

* reference

* description

* debit

* credit

* running balance

⸻

FINANCIAL REPORTS

Implement:

* Trial Balance

* Profit & Loss

* Balance Sheet

* Accounts Receivable

* Accounts Payable

* Cash Flow summary

Validate:

Trial Balance Debit Total == Credit Total

⸻

BUSINESS REPORTS

Implement:

* Sales Report

* Ticket Sales

* Visa Sales

* Package Sales

* Client Due

* Supplier Payable

* Client Ledger

* Supplier Ledger

* Daily Collection

* Daily Payments

* Expenses

* Cash

* Bank

* Mobile Banking

* Ticket Profit

* Sales by Airline

* Sales by Supplier

* Sales by Client

* Sales by User

* Profit by Service

* Monthly Performance

Provide filters such as:

* date range

* branch

* user

* client

* supplier

* airline

* service

* status

Support:

* CSV

* Excel

* PDF

* Print

where appropriate.

⸻

DOCUMENT MANAGEMENT

Use Supabase Storage.

Documents may belong to:

* Client

* Passenger

* Ticket

* Visa

* Package

* Supplier

* Invoice

* Expense

* Organization

Track:

* entity type

* entity id

* document category

* filename

* path

* MIME type

* size

* uploaded by

* expiry date

* timestamp

Use private buckets where financial or personal documents are stored.

Use signed URLs.

Validate MIME type and file size server-side.

⸻

DOCUMENT EXPIRY

Implement expiry notifications.

Example:

30 days:

warning

7 days:

urgent

expired:

critical/expired state

Useful for:

* passport

* visa

* contracts

* supplier documents

⸻

USERS AND RBAC

Roles may include:

* Owner

* Admin

* Manager

* Accountant

* Ticketing Executive

* Visa Executive

* Sales Executive

* Viewer

Implement granular permissions such as:

ticket.view

ticket.create

ticket.update

ticket.cancel

visa.view

visa.create

visa.update

invoice.view

invoice.create

invoice.update

invoice.cancel

payment.view

payment.create

expense.create

expense.approve

accounting.view

accounting.post

report.view

report.view_profit

user.manage

settings.manage

Use database-driven roles and permissions.

Do not implement authorization as UI-only logic.

⸻

AUTHORIZATION FLOW

For every protected mutation:

1. Authenticate user.

2. Resolve organization membership.

3. Validate role/permission.

4. Validate organization ownership of affected records.

5. Validate request payload.

6. Execute business transaction.

7. Write audit log.

8. Return sanitized result.

⸻

SUPABASE RLS

Implement Row Level Security on all tenant-sensitive tables.

A tenant user must never access another tenant’s data even through direct Supabase API calls.

Test tenant isolation explicitly.

⸻

AUDIT LOGS

Track sensitive activity including:

* login where practical

* ticket creation/update

* invoice creation/update/cancellation

* payment

* expense

* supplier payment

* journal posting

* refunds

* permission changes

* important settings changes

Audit records should include:

* organization

* user

* action

* entity

* entity id

* previous data when appropriate

* new data when appropriate

* timestamp

Financial audit history must not be editable by ordinary users.

⸻

FINANCIAL RECORD DELETION

Never permanently delete posted financial records through normal application workflows.

Use lifecycle states:

* Draft

* Posted

* Void

* Cancelled

* Reversed

For incorrect posted transactions, create reversal/adjustment transactions.

Maintain original audit history.

⸻

APPROVAL WORKFLOW

Prepare support for approvals for:

* large expenses

* ticket refunds

* invoice cancellations

* supplier payments

* manual journal entries

Possible states:

Draft

Pending Approval

Approved

Rejected

Posted

Design approval thresholds to be configurable later.

⸻

SEARCH

Implement global search.

Search:

* ticket number

* PNR

* invoice number

* client name

* phone

* passport

* passenger

* supplier

* visa application

Consider command palette UX such as Ctrl/Cmd + K.

⸻

NOTIFICATIONS

Build an in-app notification architecture for:

* invoice due

* supplier payable

* passport expiry

* visa deadline

* travel date

* approval request

* overdue payment

* system alerts

Design the notification layer so that email, SMS and WhatsApp channels can be added later.

⸻

MONEY HANDLING

Never use JavaScript floating-point arithmetic as the authoritative financial calculation.

In PostgreSQL use numeric/decimal types such as:

numeric(18,2)

Perform authoritative money calculations server-side/database-side.

⸻

CURRENCY

Start with organization base currency support.

Prepare schema for:

* BDT

* USD

* AED

* SAR

* EUR

* other currencies

Where necessary store:

* transaction currency

* exchange rate

* base currency amount

⸻

DATE/TIME

Store timestamps consistently.

Use organization timezone for presentation and business context.

Support Asia/Dhaka correctly.

Avoid hidden timezone conversion bugs.

⸻

DATABASE TRANSACTIONS

Critical workflows must be atomic.

Example ticket sale:

BEGIN

Validate authorization

Validate business data

Create ticket

Create invoice item

Create/update invoice

Create supplier bill/payable

Create journal entry

Create audit log

COMMIT

If any operation fails:

ROLLBACK

Do not leave partial financial state.

⸻

CONCURRENCY

Protect operations such as:

* invoice numbering

* payment allocation

* supplier payment allocation

* balance-sensitive operations

* sequential document numbering

Do not assume that only one user is using the system.

Use database constraints, transactions and locking where appropriate.

⸻

DATABASE CONSTRAINTS

Use:

* primary keys

* foreign keys

* unique constraints

* check constraints

* NOT NULL

* indexes

Examples:

money amount >= 0 where logically required

journal line debit and credit rules

unique ticket number where applicable

unique invoice number per organization

⸻

DATABASE INDEXING

Create practical indexes for:

organization_id

branch_id

client_id

supplier_id

invoice_id

ticket number

PNR

passport number

invoice number

status

transaction date

Avoid unnecessary indexes.

Explain indexes created for high-volume tables.

⸻

UI/UX

Create a premium modern enterprise SaaS interface.

Desktop:

* collapsible sidebar

* top navigation

* search

* notification center

* organization/user menu

* responsive data tables

* dashboard cards

* charts

Mobile:

prioritize core navigation:

* Home

* Sales

* Clients

* Payments

* More

Provide responsive cards/tables suitable for mobile.

Use proper:

* skeleton states

* empty states

* loading states

* validation messages

* confirmation dialogs

* success/error toasts

⸻

QUICK CREATE

Provide convenient creation actions for:

* Ticket

* Visa

* Package

* Client

* Invoice

* Payment

* Expense

⸻

ACCESSIBILITY

Use semantic HTML.

Support:

* keyboard navigation

* proper labels

* visible focus

* ARIA where required

* accessible dialogs

* reasonable contrast

⸻

SECURITY

Perform security-first development.

Implement and test:

* Supabase RLS

* server-side authorization

* Zod request validation

* secure environment variables

* signed/private storage URLs

* file restrictions

* session security

* rate limiting for sensitive APIs

* XSS prevention

* injection prevention

* tenant isolation

* audit logging

* principle of least privilege

Never expose:

SUPABASE_SERVICE_ROLE_KEY

to client-side code.

⸻

TESTING REQUIREMENTS

For every module write:

1. unit tests

2. integration tests where valuable

3. end-to-end tests for important workflows

Test:

* successful cases

* validation failures

* boundary conditions

* permissions

* tenant isolation

* concurrency-sensitive logic

* calculation integrity

* mobile responsive flows

Use:

Vitest

React Testing Library

Playwright

⸻

ACCOUNTING TEST INVARIANTS

Automatically verify:

Every posted journal:

total debit == total credit

Invoice:

grand total matches calculated components

Invoice due:

grand total

* allocations

* credits

* debits

Supplier payable:

supplier bills

* payments

* credits

Ticket profit:

selling price

* supplier cost

* attributable direct costs

Never accept silent accounting inconsistencies.

⸻

ERROR HANDLING

Create standardized error architecture.

Differentiate:

* validation error

* authentication error

* authorization error

* not found

* conflict

* accounting rule violation

* business rule violation

* database failure

* unexpected server error

Do not expose sensitive internal database information to end users.

⸻

LOGGING

Implement useful structured server logs.

Include identifiers such as:

organizationId

userId

module

operation

entityId

Do not log secrets or unnecessary sensitive personal data.

⸻

PERFORMANCE

Use:

* server components where appropriate

* pagination

* filtered DB queries

* indexed queries

* lazy loading

* optimized charts

* proper caching only for safe data

* image optimization

* dynamic loading for heavy client components

Do not load entire financial tables into the browser.

⸻

PAGINATION

Use server-side pagination for large:

* tickets

* invoices

* clients

* suppliers

* payments

* ledger entries

* audit logs

Design pagination that remains performant with large datasets.

⸻

EXPORTS

Large report exports should not freeze the UI.

Design export generation so it can later move to async jobs if necessary.

⸻

FILE STRUCTURE

Prefer feature-oriented architecture such as:

src/

app/

components/

features/

tickets/

visa/

packages/

clients/

suppliers/

invoices/

payments/

accounting/

reports/

lib/

supabase/

authorization/

accounting/

validation/

services/

types/

constants/

Do not create one giant service file.

⸻

DATABASE MIGRATIONS

All database schema changes must be represented as Supabase migrations.

Do not rely on manually editing production database tables.

Never modify an already deployed migration in a way that breaks migration history.

Create a new migration for subsequent changes.

⸻

DEVELOPMENT PROCESS

Do not attempt to generate the entire application in one uncontrolled coding pass.

Follow this workflow.

PHASE 1

Analyze requirements.

PHASE 2

Design domain architecture.

PHASE 3

Design database ERD.

PHASE 4

Define accounting model.

PHASE 5

Create Supabase migrations.

PHASE 6

Implement authentication.

PHASE 7

Implement organization and tenant architecture.

PHASE 8

Implement RBAC and RLS.

PHASE 9

Create dashboard shell and navigation.

PHASE 10

Implement clients and passengers.

PHASE 11

Implement suppliers and airlines.

PHASE 12

Implement ticket management.

PHASE 13

Implement visa.

PHASE 14

Implement packages.

PHASE 15

Implement invoices.

PHASE 16

Implement client payment allocation.

PHASE 17

Implement supplier bills/payables.

PHASE 18

Implement financial accounts.

PHASE 19

Implement double-entry accounting.

PHASE 20

Implement expenses and income.

PHASE 21

Implement documents.

PHASE 22

Implement reports.

PHASE 23

Implement dashboard analytics.

PHASE 24

Implement notifications.

PHASE 25

Implement audit logs.

PHASE 26

Implement PWA.

PHASE 27

Comprehensive automated testing.

PHASE 28

Security review.

PHASE 29

Performance review.

PHASE 30

Production deployment preparation.

⸻

VIBE CODING SAFETY RULE

Before modifying code:

1. Inspect the existing repository.

2. Understand the current architecture.

3. Identify related files.

4. Explain intended changes.

5. Make focused changes.

6. Run lint.

7. Run TypeScript check.

8. Run affected tests.

9. Run relevant E2E tests where possible.

10. Review for regressions.

Do not rewrite working modules unnecessarily.

Do not make unrelated modifications.

Do not silently change database behavior.

⸻

DEFINITION OF DONE

A feature is NOT finished because the UI looks correct.

A feature is complete only when:

* business requirements are implemented

* database schema is correct

* server validation exists

* authorization exists

* tenant isolation exists

* UI works

* loading/error/empty states exist

* relevant audit logging exists

* financial posting is correct where relevant

* tests pass

* mobile layout works

* no TypeScript errors

* no lint errors

* no critical security issue is known

⸻

RESPONSE FORMAT DURING DEVELOPMENT

Before implementing each major module, provide:

1. Requirement Interpretation

2. Business Rules

3. Database Changes

4. Security / Permissions

5. UI Components

6. Backend Logic

7. Accounting Impact

8. Edge Cases

9. Test Cases

10. Implementation Plan

Then implement the module incrementally.

After implementation provide:

Completed

Files Changed

Database Changes

Tests Run

Results

Known Limitations

Recommended Next Step

Never claim a test passed unless it was actually executed.

Never claim production readiness without performing the relevant checks.

⸻

FIRST TASK

Do NOT start building random UI pages yet.

First analyze this specification and produce:

1. Complete Product Requirement Document

2. System architecture

3. Domain model

4. Database ERD

5. Detailed PostgreSQL/Supabase table specification

6. Relationship analysis

7. Accounting architecture

8. RBAC permission matrix

9. Supabase RLS strategy

10. Ticket lifecycle

11. Visa lifecycle

12. Package lifecycle

13. Invoice lifecycle

14. Client payment lifecycle

15. Supplier payment lifecycle

16. Refund/reissue accounting flow

17. File/document architecture

18. Audit architecture

19. Reporting architecture

20. Testing strategy

21. Security threat checklist

22. Deployment architecture

23. Development roadmap

Do not generate implementation code until the architecture has been reviewed.

Where a requirement is ambiguous, make a reasonable enterprise SaaS assumption, document that assumption clearly and mark it as configurable.

Design the system so that Travello-Manager can begin as a single travel company’s platform but evolve into a commercial multi-tenant Travel Management SaaS without a fundamental rewrite.

Note : I attached reference image.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://travello-manager.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/303afd05-c658-40a7-9ca1-4d64e30a2b56).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
