import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { navGroupItems } from "@/components/nav-config";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  buildAgeing,
  buildProfitAndLoss,
  journalLinesQuery,
  payablesQuery,
  presetPeriod,
  receivablesQuery,
} from "@/lib/reports";
import { localDateISO } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reports/")({
  head: () =>
    pageHead("Reports", "Profit, balance sheet, sales and ageing reports for your agency."),
  component: ReportsOverview,
});

const DESCRIPTIONS: Record<string, string> = {
  "/reports/profit-loss": "Sales less supplier costs and running expenses, for any period.",
  "/reports/balance-sheet": "Cash, dues, payables and equity on a date.",
  "/reports/sales": "Ticket, visa and package sales by month.",
  "/reports/receivables": "Which clients owe what, and for how long.",
  "/reports/payables": "Which suppliers you owe, and for how long.",
};

function ReportsOverview() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canView = can(membership, "report.view");
  const canProfit = can(membership, "report.view_profit");
  const month = presetPeriod("this_month");
  const today = localDateISO();

  const lines = useQuery({ ...journalLinesQuery(orgId, month.to), enabled: !!orgId && canProfit });
  const receivables = useQuery({ ...receivablesQuery(orgId), enabled: !!orgId && canView });
  const payables = useQuery({ ...payablesQuery(orgId), enabled: !!orgId && canView });

  const pnl = useMemo(
    () => (lines.data ? buildProfitAndLoss(lines.data, month.from, month.to) : null),
    [lines.data, month.from, month.to],
  );
  const recv = useMemo(
    () => (receivables.data ? buildAgeing(receivables.data, today) : null),
    [receivables.data, today],
  );
  const pay = useMemo(
    () => (payables.data ? buildAgeing(payables.data, today) : null),
    [payables.data, today],
  );

  const figure: Record<string, { value: string; note: string } | null | undefined> = {
    "/reports/profit-loss": pnl && {
      value: money(pnl.netProfit, currency),
      note: "Net profit this month",
    },
    "/reports/receivables": recv && {
      value: money(recv.grandTotal, currency),
      note: `${money(recv.overdue, currency)} overdue`,
    },
    "/reports/payables": pay && {
      value: money(pay.grandTotal, currency),
      note: `${money(pay.overdue, currency)} overdue`,
    },
  };
  const reports = navGroupItems("reports").filter((r) => r.to !== "/reports");

  return (
    <AppShell title="Reports">
      <div className="space-y-6">
        <PageHeader
          title="Reports"
          description="Built from your posted journal entries, invoices and supplier bills. Every report exports to CSV."
        />
        {!canView ? (
          <NoAccess />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reports.map((r) => {
              const locked = r.permission === "report.view_profit" && !canProfit;
              const f = figure[r.to];
              const loading = f === undefined && r.to in figure && !locked;
              return (
                <Link
                  key={r.to}
                  to={r.to}
                  disabled={locked}
                  className="group flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-md aria-disabled:opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                      <r.icon className="size-4" />
                    </span>
                    <span className="font-medium">{r.label}</span>
                    <ArrowRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{DESCRIPTIONS[r.to]}</p>
                  {loading ? (
                    <Skeleton className="mt-4 h-10 w-40" />
                  ) : f ? (
                    <div className="mt-4">
                      <p className="text-lg font-semibold tabular-nums">{f.value}</p>
                      <p className="text-xs text-muted-foreground">{f.note}</p>
                    </div>
                  ) : locked ? (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Needs the profit permission.
                    </p>
                  ) : null}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
