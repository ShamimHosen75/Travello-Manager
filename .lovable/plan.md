# Responsive app-wide rollout

## Goal
Make every Travello-Manager screen comfortable and reliable on phones, tablets, laptops, and wide desktops without changing business behavior.

## What will change
- Strengthen the shared app frame: mobile sidebar drawer, compact top bar, safe page widths, predictable scrolling, and touch-friendly navigation.
- Make all popup forms fit small screens, scroll internally when tall, keep close/actions reachable, and stack form fields and buttons appropriately.
- Standardize page headers and filter/action rows so titles truncate safely and actions stack or wrap without clipping.
- Keep dense financial and operational tables usable through contained horizontal scrolling, stable column widths, and clear mobile scroll affordances.
- Adapt cards, KPI grids, charts, tabs, detail summaries, ledgers, and search results across all Operations, Finance, Marketing, and Administration pages.
- Fix page-specific width and overflow problems in GDS search, roles/permissions, user controls, accounting tables, booking/ticket details, and other dense screens found during the audit.

## Validation
- Check representative screens from every module group at phone (390×844), tablet (768×1024), and desktop (1280×1800) sizes.
- Exercise the mobile sidebar, dialogs, forms, tabs, filters, tables, charts, and detail pages.
- Confirm there is no page-level horizontal overflow, clipped text, unreachable action, or overlapping interface in light and dark themes.

## Technical details
- Preserve existing TanStack routes, permissions, accounting behavior, tenant isolation, and server logic.
- Prefer shared responsive primitives and semantic Tailwind utilities, then apply targeted fixes only where necessary.
- Use mobile-first grids with `min-w-0`, fixed controls with `shrink-0`, contained table overflow, and viewport-bounded dialogs.
