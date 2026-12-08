import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { Headline } from "@/components/reports/headline";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Download } from "lucide-react";
import { dashboardChartsQuery, type MonthPoint } from "@/lib/charts";
import { money } from "@/lib/clients";
import { downloadCsv } from "@/lib/csv";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/reports/sales")({
  head: () => pageHead("Sales by service", "Ticket, visa and package sales and profit by month."),
  component: SalesReportPage,
});

const SERVICES = [
  { key: "ticket", label: "Air tickets", color: "var(--chart-1)" },
  { key: "visa", label: "Visa", color: "var(--chart-2)" },
  { key: "package", label: "Tour packages", color: "var(--chart-3)" },
] as const;

function compact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(Math.round(value));
}

function SalesReportPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const allowed = can(membership, "report.view");
  const [months, setMonths] = useState(12);
  const charts = useQuery({ ...dashboardChartsQuery(orgId, months), enabled: !!orgId && allowed });
  const rows = charts.data?.months ?? [];
  const showProfit = !!charts.data?.show_profit;

  const totals = rows.reduce(
    (t, m) => ({
      ticket: t.ticket + m.ticket_sales,
      visa: t.visa + m.visa_sales,
      package: t.package + m.package_sales,
      sales: t.sales + m.sales,
      profit: t.profit + (m.profit ?? 0),
    }),
    { ticket: 0, visa: 0, package: 0, sales: 0, profit: 0 },
  );

  const exportCsv = () =>
    downloadCsv(`sales-by-service-${months}-months.csv`, [
      [
        "Month",
        "Air tickets",
        "Visa",
        "Tour packages",
        "Total sales",
        ...(showProfit ? ["Profit"] : []),
      ],
      ...rows.map((m) => [
        m.label,
        m.ticket_sales,
        m.visa_sales,
        m.package_sales,
        m.sales,
        ...(showProfit ? [m.profit ?? 0] : []),
      ]),
    ]);

  return (
    <AppShell title="Sales by service">
      <div className="space-y-6">
        <PageHeader
          title="Sales by service"
          description="Sales by month for each line of business, from the tickets, visa applications and packages you recorded."
          actions={
            allowed && (
              <>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={String(months)}
                  onValueChange={(v) => v && setMonths(Number(v))}
                >
                  <ToggleGroupItem value="6">6 months</ToggleGroupItem>
                  <ToggleGroupItem value="12">12 months</ToggleGroupItem>
                </ToggleGroup>
                <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
                  <Download />
                  Export CSV
                </Button>
              </>
            )
          }
        />
        {!allowed ? (
          <NoAccess />
        ) : charts.isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : charts.error ? (
          <p className="text-sm text-destructive">Could not load sales: {charts.error.message}</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Headline
                label={`Sales, last ${months} months`}
                value={money(totals.sales, currency)}
              />
              {SERVICES.map((s) => (
                <Headline
                  key={s.key}
                  label={s.label}
                  value={money(totals[s.key], currency)}
                  note={
                    totals.sales
                      ? `${((totals[s.key] / totals.sales) * 100).toFixed(0)}% of sales`
                      : undefined
                  }
                />
              ))}
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Monthly sales</CardTitle>
                <CardDescription>Stacked by service, in {currency}.</CardDescription>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} margin={{ left: 4, right: 8 }}>
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                      className="stroke-border"
                    />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis
                      tickFormatter={compact}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                      fontSize={12}
                    />
                    <Tooltip
                      formatter={(v: number) => money(v, currency)}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        color: "var(--popover-foreground)",
                      }}
                      cursor={{ fill: "var(--muted)" }}
                    />
                    <Legend iconType="circle" iconSize={8} />
                    {SERVICES.map((s, i) => (
                      <Bar
                        key={s.key}
                        dataKey={`${s.key}_sales`}
                        name={s.label}
                        stackId="sales"
                        fill={s.color}
                        radius={i === SERVICES.length - 1 ? [4, 4, 0, 0] : 0}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <DataTable<MonthPoint>
              rows={[...rows].reverse()}
              getRowId={(m) => m.month}
              pageSize={12}
              columns={[
                { id: "month", header: "Month", primary: true, cell: (m) => m.label },
                {
                  id: "ticket",
                  header: "Air tickets",
                  align: "right",
                  cell: (m) => money(m.ticket_sales, currency),
                },
                {
                  id: "visa",
                  header: "Visa",
                  align: "right",
                  cell: (m) => money(m.visa_sales, currency),
                },
                {
                  id: "package",
                  header: "Packages",
                  align: "right",
                  cell: (m) => money(m.package_sales, currency),
                },
                {
                  id: "sales",
                  header: "Total",
                  align: "right",
                  cell: (m) => <b>{money(m.sales, currency)}</b>,
                },
                ...(showProfit
                  ? [
                      {
                        id: "profit",
                        header: "Profit",
                        align: "right" as const,
                        cell: (m: MonthPoint) => money(m.profit ?? 0, currency),
                      },
                    ]
                  : []),
              ]}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
