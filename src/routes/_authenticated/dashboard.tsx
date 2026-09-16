import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DashboardCharts } from "@/components/dashboard-charts";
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

function Change({ value }: { value: number | null }) {
  if (value === null) {
    return <p className="text-xs text-muted-foreground">No figures for last month</p>;
  }
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className={`flex items-center gap-1 text-xs ${up ? "text-primary" : "text-destructive"}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {Math.abs(value).toFixed(1)}% vs last month
    </p>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const { data: membership, isLoading } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canReport = can(membership, "report.view");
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
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Welcome to {membership?.organization.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              Signed in as {membership?.role.name} with {membership?.permissions.length ?? 0}{" "}
              permissions.
            </p>
          </div>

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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 w-full" />
              ))}
            </div>
          ) : kpis.error ? (
            <p className="text-sm text-destructive">
              We could not load your figures. Please refresh and try again.
            </p>
          ) : k ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Sales this month</CardDescription>
                    <CardTitle className="text-2xl">{money(k.sales, currency)}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <Change value={percentChange(k.sales, k.sales_prev)} />
                    <p className="text-xs text-muted-foreground">
                      Tickets {money(k.ticket_sales, currency)} · visa{" "}
                      {money(k.visa_sales, currency)} · packages{" "}
                      {money(k.package_sales, currency)}
                    </p>
                  </CardContent>
                </Card>

                {k.show_profit && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Profit this month</CardDescription>
                      <CardTitle className="text-2xl">{money(k.profit ?? 0, currency)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Change value={percentChange(k.profit ?? 0, k.profit_prev ?? 0)} />
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Client dues</CardDescription>
                    <CardTitle className="text-2xl">
                      {money(k.client_receivable, currency)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Outstanding from posted entries ·{" "}
                      <Link to="/clients/ledger" className="underline">
                        Client ledger
                      </Link>
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Supplier payable</CardDescription>
                    <CardTitle className="text-2xl">
                      {money(k.supplier_payable, currency)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Unpaid posted supplier bills ·{" "}
                      <Link to="/suppliers/ledger" className="underline">
                        Supplier ledger
                      </Link>
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Cash, bank &amp; mobile</CardDescription>
                    <CardTitle className="text-2xl">{money(k.cash_and_bank, currency)}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Balance from posted entries</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Unpaid invoices</CardDescription>
                    <CardTitle className="text-2xl">
                      {money(k.invoices_outstanding, currency)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      {money(k.invoices_overdue, currency)} past its due date
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Draft invoices</CardDescription>
                    <CardTitle className="text-2xl">{k.invoices_draft}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Waiting to be posted</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Sales not yet invoiced</CardDescription>
                    <CardTitle className="text-2xl">{k.uninvoiced_sales}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Tickets, visas and packages</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Live package bookings</CardDescription>
                    <CardTitle className="text-2xl">{k.packages_live}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Draft, confirmed or travelling
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Open bookings</CardDescription>
                    <CardTitle className="text-2xl">{k.bookings_open}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      <Link to="/bookings" className="hover:underline">
                        {money(k.bookings_value, currency)} quoted
                      </Link>
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Holds expiring soon</CardDescription>
                    <CardTitle className="text-2xl">{k.bookings_expiring}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Within the next three days</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Visa applications in progress</CardDescription>
                    <CardTitle className="text-2xl">{k.visa_pipeline}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Draft, submitted or awaiting a decision
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Passports expiring soon</CardDescription>
                    <CardTitle className="text-2xl">{k.passports_expiring}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Within the next six months</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Travelling in 14 days</CardDescription>
                    <CardTitle className="text-2xl">{k.upcoming_travel}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Live tickets with a travel date</p>
                  </CardContent>
                </Card>
              </div>

              {orgId && <MarketingLeadsPanel orgId={orgId} />}

              {orgId && <DashboardCharts orgId={orgId} currency={currency} months={6} />}
            </>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
