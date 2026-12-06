# Travello Manager documentation

| #   | Document                                                | For                                        |
| --- | ------------------------------------------------------- | ------------------------------------------ |
| 1   | [Product overview](01-overview.md)                      | What the product does, modules and status  |
| 2   | [Setup and environment](02-setup.md)                    | Running locally, env vars, migrations, CI  |
| 3   | [Architecture](03-architecture.md)                      | System, MVC / layered map, flows, auth     |
| 4   | [Data model](04-data-model.md)                          | ERD, views, RPC catalog, RLS               |
| 5   | [QA testing plan](05-qa-testing-plan.md)                | Test strategy, suites, manual checklist    |
| 6   | [Roadmap](06-roadmap.md)                                | Phased plan to SaaS and mobile             |
| 7   | [SaaS readiness](07-saas-readiness.md)                  | Multi-tenancy, billing, admin, security    |
| 8   | [Mobile app strategy](08-mobile-app.md)                 | Capacitor vs Expo, Play Store plan         |
| 9   | [Moving to your own Supabase](09-supabase-migration.md) | Step-by-step off Lovable Cloud             |
| 10  | [Audit report](10-audit-report.md)                      | Bugs and security findings, fixed and open |

Background material:

- [product-spec.md](product-spec.md): the original product brief the app was generated from.
- [architecture/](architecture/00-overview.md): the first design notes (domain model,
  accounting posting rules, permission matrix). Some parts describe plans that are not built
  yet; the numbered documents above describe the code as it is.

Diagrams are written in [Mermaid](https://mermaid.js.org) and render directly on GitHub.
