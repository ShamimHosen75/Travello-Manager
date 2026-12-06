# 6. Roadmap

Planning horizon: December 2026 to June 2027. Priorities follow the audit
([10-audit-report.md](10-audit-report.md)) and the SaaS and mobile goals
([07-saas-readiness.md](07-saas-readiness.md), [08-mobile-app.md](08-mobile-app.md)).

```mermaid
gantt
  title Travello Manager roadmap
  dateFormat YYYY-MM-DD
  axisFormat %b %Y
  section Phase 0 Stabilise
  Lint, CI, RLS hardening, docs (this PR)  :done, p0a, 2026-11-30, 1d
  Invites, password reset, passenger checks :p0b, 2026-12-01, 14d
  Error tracking and security headers      :p0c, 2026-12-08, 7d
  section Phase 1 Own the stack
  Own Supabase staging and prod            :p1a, 2026-12-15, 7d
  Remove Lovable-only code, own hosting    :p1b, after p1a, 10d
  Data migration and cutover               :milestone, p1c, 2027-01-12, 1d
  section Phase 2 Complete the ERP
  Expenses module                          :p2a, 2027-01-13, 14d
  P and L, balance sheet, report exports   :p2b, after p2a, 21d
  Org settings edit, branches UI           :p2c, 2027-01-20, 14d
  Documents and passport scans (Storage)   :p2d, after p2c, 14d
  section Phase 3 SaaS launch
  Per-tenant webhook routing               :p3a, 2027-02-01, 7d
  Plans, Stripe billing, trials            :p3b, 2027-02-15, 21d
  Platform admin console                   :p3c, after p3b, 14d
  Public launch                            :milestone, p3d, 2027-03-31, 1d
  section Phase 4 Mobile
  PWA manifest and offline shell           :p4a, 2027-03-01, 7d
  Capacitor Android build, push, camera    :p4b, after p4a, 21d
  Play Store release                       :milestone, p4c, 2027-04-15, 1d
  section Phase 5 Grow
  Notifications (email, WhatsApp)          :p5a, 2027-04-15, 21d
  Quotations and online payments links     :p5b, after p5a, 21d
  Public API and outgoing webhooks         :p5c, 2027-05-15, 28d
```

## Phase 0: stabilise (December 2026)

- [x] CI green: lint, type check, unit tests, build, database checks
- [x] Block direct writes that bypass accounting RPCs
- [x] Fix UTC date defaults and onboarding redirect
- [x] Full documentation set
- [ ] Staff invitations with role (`org_invitations` + `accept_invitation`)
- [ ] Forgot / reset password
- [ ] Passenger same-org checks in ticket, visa, booking and package RPCs
- [ ] Sentry, security headers, rate limits on auth and webhooks
- [ ] Hide API keys and outgoing webhooks pages until they work
- [ ] Booking confirmation items from `roadmap.md` (hotel dates on new bookings, confirmation page)

## Phase 1: own the stack (December 2026 to January 2027)

- [ ] Supabase staging and production projects in your account
- [ ] Consolidate migrations into Supabase CLI, generate types in CI
- [ ] Replace Lovable OAuth broker, webhook verifier and error reporting
- [ ] Deploy to Cloudflare Workers or Vercel with custom domain
- [ ] Copy data and auth users, reconcile ledgers, cut over

## Phase 2: complete the ERP (January to February 2027)

- [ ] Expenses (with approval, `expense.*` permissions already exist)
- [ ] Profit and loss, balance sheet, cash book, bank book; CSV and PDF export
- [ ] Edit organization settings (logo, currency, FY, invoice prefix, tax)
- [ ] Branch management and branch filters
- [ ] Client and supplier edit screens (through new RPCs)
- [ ] Document storage for passports and visas (private buckets, signed URLs)
- [ ] Server-side pagination on all lists

## Phase 3: SaaS launch (February to March 2027)

- [ ] Per-tenant routing for Meta and WhatsApp webhooks
- [ ] Plans, Stripe (plus local gateway) subscriptions, trials, dunning, read-only on past due
- [ ] Plan limits enforced in RPCs (seats, modules)
- [ ] Platform admin console
- [ ] Terms, privacy policy, data export and deletion
- [ ] Marketing site and self-serve signup

## Phase 4: mobile (March to April 2027)

- [ ] PWA manifest, icons, service worker
- [ ] Capacitor Android app with native session storage and deep-link OAuth
- [ ] Push notifications for visa deadlines, hold expiry and payments
- [ ] Camera upload for passports
- [ ] Play Store internal, closed and production tracks

## Phase 5: grow (April 2027 onwards)

- [ ] Email and WhatsApp notifications to clients (invoices, dues, travel reminders)
- [ ] Quotations that convert to bookings and invoices
- [ ] Payment links for clients
- [ ] Versioned public API with key auth, outgoing webhook delivery with retries
- [ ] Multi-currency with revaluation
- [ ] Expo companion app if field staff need offline native features

## How to track

Create one GitHub issue per unchecked item, label by phase (`phase-0` … `phase-5`) and
priority (`P0`–`P2`), and use a GitHub Project board with columns Backlog, Next, In progress,
Review, Done.
