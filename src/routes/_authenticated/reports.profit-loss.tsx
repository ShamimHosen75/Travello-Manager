import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { PeriodToolbar } from "@/components/reports/report-toolbar";
import { Headline } from "@/components/reports/headline";
import { StatementTable } from "@/components/reports/statement-table";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/clients";
import { downloadCsv } from "@/lib/csv";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { buildProfitAndLoss, journalLinesQuery, presetPeriod } from "@/lib/reports";

export const Route = createFileRoute("/_authenticated/reports/profit-loss")({
  head: () =>
    pageHead("Profit & loss", "Sales, cost of sales, expenses and net profit for a period."),
  component: ProfitLossPage,
});

function ProfitLossPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const allowed = can(membership, "report.view_profit");
  const [period, setPeriod] = useState(() => presetPeriod("this_month"));
  const lines = useQuery({ ...journalLinesQuery(orgId, period.to), enabled: !!orgId && allowed });
  const pnl = useMemo(
    () => buildProfitAndLoss(lines.data ?? [], period.from, period.to),
    [lines.data, period],
  );

  const exportCsv = () =>
    downloadCsv(`profit-and-loss-${period.from}-to-${period.to}.csv`, [
      ["Section", "Code", "Account", "Amount"],
      ...[pnl.revenue, pnl.costOfSales, pnl.expenses].flatMap((s) =>
        s.rows.map((r) => [s.title, r.code, r.name, r.amount]),
      ),
      ["Gross profit", "", "", pnl.grossProfit],
      ["Net profit", "", "", pnl.netProfit],
    ]);

  return (
    <AppShell title="Profit & loss">
      <div className="space-y-6">
        <PageHeader
          title="Profit & loss"
          description="From posted journal entries. Ticket, visa and package sales, their supplier costs, and your running expenses."
        />
        {!allowed ? (
          <NoAccess what="profit figures" />
        ) : (
          <>
            <PeriodToolbar period={period} onChange={setPeriod} onExport={exportCsv} />
            {lines.isLoading ? (
              <Skeleton className="h-96 w-full" />
            ) : lines.error ? (
              <p className="text-sm text-destructive">
                Could not load the ledger: {lines.error.message}
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Headline label="Sales" value={money(pnl.revenue.total, currency)} />
                  <Headline label="Gross profit" value={money(pnl.grossProfit, currency)} />
                  <Headline
                    label="Net profit"
                    value={money(pnl.netProfit, currency)}
                    note={pnl.margin === null ? "No sales" : `${pnl.margin.toFixed(1)}% of sales`}
                    negative={pnl.netProfit < 0}
                  />
                </div>
                <StatementTable
                  currency={currency}
                  blocks={[
                    { kind: "section", section: pnl.revenue },
                    { kind: "section", section: pnl.costOfSales },
                    { kind: "total", label: "Gross profit", amount: pnl.grossProfit },
                    { kind: "section", section: pnl.expenses },
                    { kind: "total", label: "Net profit", amount: pnl.netProfit, strong: true },
                  ]}
                />
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
