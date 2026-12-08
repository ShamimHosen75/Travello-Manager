import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SETTINGS_NAV, findActivePath } from "@/components/nav-config";
import { cn } from "@/lib/utils";

const ALL_PATHS = SETTINGS_NAV.flatMap((s) => s.items.map((i) => i.to as string));

function SettingsNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = findActivePath(pathname, ALL_PATHS);

  return (
    <>
      {/* Phones and tablets: one scrolling row of pills. */}
      <nav
        aria-label="Settings"
        className="responsive-table -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:-mx-4 sm:px-4 lg:hidden"
      >
        {SETTINGS_NAV.flatMap((s) => s.items).map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
              item.to === active
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent",
            )}
          >
            <item.icon className="size-3.5" />
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Desktop: a side menu card, as in the reference design. */}
      <nav
        aria-label="Settings"
        className="sticky top-20 hidden self-start rounded-xl border bg-card p-2 shadow-sm lg:block"
      >
        {SETTINGS_NAV.map((section) => (
          <div key={section.label} className="py-1">
            <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                      item.to === active
                        ? "bg-primary font-medium text-primary-foreground shadow-sm"
                        : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

/** Frame for every /settings page: the settings menu beside the page. */
export function SettingsLayout({
  title,
  description,
  meta,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AppShell title="Settings">
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6">
        <SettingsNav />
        <div className="min-w-0 space-y-6">
          <PageHeader title={title} description={description} meta={meta} actions={actions} />
          {children}
        </div>
      </div>
    </AppShell>
  );
}
