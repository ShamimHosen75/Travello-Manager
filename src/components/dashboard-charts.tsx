import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardChartsQuery } from "@/lib/charts";
import { money } from "@/lib/clients";

const SERIES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function compact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(Math.round(value));
}

export function DashboardCharts({
  orgId,
  currency,
  months = 6,
}: {
  orgId: string;
  currency: string;
  months?: number;
}) {
  const charts = useQuery(dashboardChartsQuery(orgId, months));

  if (charts.isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-72 w-full" />
        ))}
      </div>
    );
  }
  if (charts.error || !charts.data) {
    return (
      <p className="text-sm text-destructive">
        We could not load the charts. Please refresh and try again.
      </p>
    );
  }

  const data = charts.data;
  const rows = data.months ?? [];
  const hasSales = rows.some((r) => r.sales > 0);
  const hasBooks = rows.some((r) => r.income > 0 || r.expense > 0);
  const mix = [
    { name: "Air tickets", value: data.sales_mix?.ticket ?? 0 },
    { name: "Visa", value: data.sales_mix?.visa ?? 0 },
    { name: "Packages", value: data.sales_mix?.package ?? 0 },
  ].filter((m) => m.value > 0);

  const fmt = (v: number | string) => money(Number(v), currency);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="rounded-2xl lg:col-span-2">
        <CardHeader>
          <CardTitle>Sales overview</CardTitle>
          <CardDescription>
            Monthly selling value of tickets, visas and packages over the last {months} months.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {!hasSales ? (
            <p className="text-sm text-muted-foreground">
              No sales recorded yet — book a ticket, visa or package and this fills in.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                <XAxis dataKey="label" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={compact} />
                <Tooltip formatter={fmt} />
                <Legend />
                <Bar
                  dataKey="ticket_sales"
                  name="Air tickets"
                  stackId="s"
                  fill={SERIES[0]}
                  radius={[0, 0, 0, 0]}
                />
                <Bar dataKey="visa_sales" name="Visa" stackId="s" fill={SERIES[1]} />
                <Bar
                  dataKey="package_sales"
                  name="Packages"
                  stackId="s"
                  fill={SERIES[2]}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {data.show_profit && (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Profit overview</CardTitle>
            <CardDescription>Monthly profit by what you sold.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {!hasSales ? (
              <p className="text-sm text-muted-foreground">Nothing to show yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis dataKey="label" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={compact} />
                  <Tooltip formatter={fmt} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Total profit"
                    stroke={SERIES[0]}
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ticket_profit"
                    name="Tickets"
                    stroke={SERIES[1]}
                    strokeWidth={1.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="visa_profit"
                    name="Visa"
                    stroke={SERIES[2]}
                    strokeWidth={1.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="package_profit"
                    name="Packages"
                    stroke={SERIES[3]}
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Income and expense</CardTitle>
          <CardDescription>From posted entries in your books, month by month.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {!hasBooks ? (
            <p className="text-sm text-muted-foreground">
              Nothing posted to your books yet — post an invoice or a supplier bill.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                <XAxis dataKey="label" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={compact} />
                <Tooltip formatter={fmt} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke={SERIES[0]}
                  fill={SERIES[0]}
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Cost and expense"
                  stroke={SERIES[3]}
                  fill={SERIES[3]}
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Sales mix</CardTitle>
          <CardDescription>Share of selling value by product.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {mix.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing sold in this period yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip formatter={fmt} />
                <Legend />
                <Pie data={mix} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>
                  {mix.map((m, i) => (
                    <Cell key={m.name} fill={SERIES[i % SERIES.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Where the money goes</CardTitle>
          <CardDescription>Cost and expense accounts in this period.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {(data.expense_breakdown ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No costs posted in this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.expense_breakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                <XAxis type="number" fontSize={12} tickFormatter={compact} />
                <YAxis type="category" dataKey="name" width={120} fontSize={12} />
                <Tooltip formatter={fmt} />
                <Bar dataKey="amount" name="Amount" fill={SERIES[4]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
