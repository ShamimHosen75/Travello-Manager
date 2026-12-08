import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  BookUser,
  CalendarCheck,
  FileClock,
  FilePen,
  HandCoins,
  Hourglass,
  Landmark,
  Package,
  PiggyBank,
  PlaneTakeoff,
  ReceiptText,
  Stamp,
  Ticket,
  TrendingUp,
  Truck,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DashboardCharts } from "@/components/dashboard-charts";
import { AttentionQueue } from "@/components/dashboard/attention-queue";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { ChangePill, HeroStat, SectionLabel, StatCard } from "@/components/dashboard-stats";
import { Button } from "@/components/ui/button";
import { MarketingLeadsPanel } from "@/components/marketing-leads-panel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { dashboardKpisQuery, percentChange } from "@/lib/visa";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Travello-Manager" },
      {
        name: "description",
        content: "Your agency at a glance: sales, dues, payables and cash position.",
      },
      { property: "og:title", content: "Dashboard — Travello-Manager" },
      {
        property: "og:description",
        content: "Sales, receivables, payables and cash for your travel agency.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const { data: membership, isLoading } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canReport = can(membership, "report.view");
  const canAudit = can(membership, "audit.view");
  const kpis = useQuery({ ...dashboardKpisQuery(orgId), enabled: !!orgId && canReport });

  useEffect(() => {
    if (!isLoading && !membership) navigate({ to: "/onboarding", replace: true });
  }, [isLoading, membership, navigate]);

  const k = kpis.data;

  return (
    <AppShell title="Dashboard">
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <WelcomeBanner
            name={membership?.organization.name ?? ""}
            role={membership?.role.name ?? ""}
            permissions={membership?.permissions.length ?? 0}
          />

          {!canReport ? (
            <Card>
              <CardHeader>
                <CardTitle>Figures are hidden for your role</CardTitle>
                <CardDescription>
                  Ask an owner or admin to grant you reporting access to see the agency totals.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : kpis.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full rounded-2xl" />
              ))}
            </div>
          ) : kpis.error ? (
            <p className="text-sm text-destructive">
              We could not load your figures. Please refresh and try again.
            </p>
          ) : k ? (
            <>
              <section className="space-y-3">
                <SectionLabel>This month</SectionLabel>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <HeroStat
                    tone="blue"
                    icon={TrendingUp}
                    label="Sales this month"
                    value={money(k.sales, currency)}
                  >
                    <ChangePill value={percentChange(k.sales, k.sales_prev)} />
                    <p>
                      Tickets {money(k.ticket_sales, currency)} · visa{" "}
                      {money(k.visa_sales, currency)} · packages {money(k.package_sales, currency)}
                    </p>
                  </HeroStat>

                  {k.show_profit && (
                    <HeroStat
                      tone="cyan"
                      icon={PiggyBank}
                      label="Profit this month"
                      value={money(k.profit ?? 0, currency)}
                    >
                      <ChangePill value={percentChange(k.profit ?? 0, k.profit_prev ?? 0)} />
                    </HeroStat>
                  )}

                  <HeroStat
                    tone="purple"
                    icon={HandCoins}
                    label="Client dues"
                    value={money(k.client_receivable, currency)}
                  >
                    <p>
                      Outstanding from posted entries ·{" "}
                      <Link to="/clients/ledger">Client ledger</Link>
                    </p>
                  </HeroStat>

                  <HeroStat
                    tone="orange"
                    icon={Truck}
                    label="Supplier payable"
                    value={money(k.supplier_payable, currency)}
                  >
                    <p>
                      Unpaid posted supplier bills ·{" "}
                      <Link to="/suppliers/ledger">Supplier ledger</Link>
                    </p>
                  </HeroStat>
                </div>
              </section>

              <section className="space-y-3">
                <SectionLabel>Money</SectionLabel>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  <StatCard
                    tone="blue"
                    icon={Landmark}
                    label="Cash, bank & mobile"
                    value={money(k.cash_and_bank, currency)}
                  >
                    Balance from posted entries
                  </StatCard>
                  <StatCard
                    tone="orange"
                    icon={ReceiptText}
                    label="Unpaid invoices"
                    value={money(k.invoices_outstanding, currency)}
                  >
                    {money(k.invoices_overdue, currency)} past its due date
                  </StatCard>
                  <StatCard
                    tone="purple"
                    icon={FilePen}
                    label="Draft invoices"
                    value={k.invoices_draft}
                  >
                    Waiting to be posted
                  </StatCard>
                  <StatCard
                    tone="cyan"
                    icon={FileClock}
                    label="Sales not yet invoiced"
                    value={k.uninvoiced_sales}
                  >
                    Tickets, visas and packages
                  </StatCard>
                  <StatCard
                    tone="blue"
                    icon={Package}
                    label="Live package bookings"
                    value={k.packages_live}
                  >
                    Draft, confirmed or travelling
                  </StatCard>
                </div>
              </section>

              <section className="space-y-3">
                <SectionLabel>Operations</SectionLabel>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  <StatCard
                    tone="blue"
                    icon={CalendarCheck}
                    label="Open bookings"
                    value={k.bookings_open}
                  >
                    <Link to="/bookings" className="hover:text-foreground hover:underline">
                      {money(k.bookings_value, currency)} quoted
                    </Link>
                  </StatCard>
                  <StatCard
                    tone="orange"
                    icon={Hourglass}
                    label="Holds expiring soon"
                    value={k.bookings_expiring}
                  >
                    Within the next three days
                  </StatCard>
                  <StatCard
                    tone="purple"
                    icon={Stamp}
                    label="Visa applications in progress"
                    value={k.visa_pipeline}
                  >
                    Draft, submitted or awaiting a decision
                  </StatCard>
                  <StatCard
                    tone="orange"
                    icon={BookUser}
                    label="Passports expiring soon"
                    value={k.passports_expiring}
                  >
                    Within the next six months
                  </StatCard>
                  <StatCard
                    tone="cyan"
                    icon={PlaneTakeoff}
                    label="Travelling in 14 days"
                    value={k.upcoming_travel}
                  >
                    Live tickets with a travel date
                  </StatCard>
                </div>
              </section>

              {orgId && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <AttentionQueue orgId={orgId} />
                  {canAudit ? (
                    <RecentActivity orgId={orgId} />
                  ) : (
                    <MarketingLeadsPanel orgId={orgId} />
                  )}
                </div>
              )}

              {orgId && canAudit && <MarketingLeadsPanel orgId={orgId} />}

              {orgId && <DashboardCharts orgId={orgId} currency={currency} months={6} />}
            </>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function WelcomeBanner({
  name,
  role,
  permissions,
}: {
  name: string;
  role: string;
  permissions: number;
}) {
  const now = new Date();
  const today = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="dashboard-banner relative overflow-hidden rounded-2xl border p-5 shadow-sm sm:p-6">
      <div
        aria-hidden
        className="absolute -top-20 -right-16 size-64 rounded-full border-[28px] border-primary/5"
      />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">
            {greeting(now.getHours())} · {today}
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-balance">
            Welcome to {name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as {role} with {permissions} permissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/bookings">
              <CalendarCheck />
              Bookings
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="bg-card/70 backdrop-blur">
            <Link to="/tickets">
              <Ticket />
              Tickets
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="bg-card/70 backdrop-blur">
            <Link to="/invoices">
              <ReceiptText />
              Invoices
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
