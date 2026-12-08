import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { AsOfToolbar } from "@/components/reports/report-toolbar";
import { StatementTable } from "@/components/reports/statement-table";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/clients";
import { downloadCsv } from "@/lib/csv";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { buildBalanceSheet, journalLinesQuery } from "@/lib/reports";
import { localDateISO } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reports/balance-sheet")({
  head: () => pageHead("Balance sheet", "What the agency owns and owes on a date."),
  component: BalanceSheetPage,
});

function BalanceSheetPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const allowed = can(membership, "report.view_profit");
  const [asOf, setAsOf] = useState(() => localDateISO());
  const lines = useQuery({ ...journalLinesQuery(orgId, asOf), enabled: !!orgId && allowed });
  const bs = useMemo(() => buildBalanceSheet(lines.data ?? [], asOf), [lines.data, asOf]);

  const exportCsv = () =>
    downloadCsv(`balance-sheet-${asOf}.csv`, [
      ["Section", "Code", "Account", "Amount"],
      ...[bs.assets, bs.liabilities, bs.equity].flatMap((s) =>
        s.rows.map((r) => [s.title, r.code, r.name, r.amount]),
      ),
      ["Equity", "", "Profit to date (not yet closed)", bs.currentEarnings],
      ["Total assets", "", "", bs.assets.total],
      ["Total liabilities and equity", "", "", bs.totalLiabilitiesAndEquity],
    ]);

  return (
    <AppShell title="Balance sheet">
      <div className="space-y-6">
        <PageHeader
          title="Balance sheet"
          description="Cash, bank and mobile wallets, client dues, supplier payables and owner's equity on the chosen date."
        />
        {!allowed ? (
          <NoAccess what="the balance sheet" />
        ) : (
          <>
            <AsOfToolbar asOf={asOf} onChange={setAsOf} onExport={exportCsv} />
            {lines.isLoading ? (
              <Skeleton className="h-96 w-full" />
            ) : lines.error ? (
              <p className="text-sm text-destructive">
                Could not load the ledger: {lines.error.message}
              </p>
            ) : (
              <>
                {bs.difference === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="size-4 text-chart-5" /> Assets equal liabilities plus
                    equity.
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-destructive">
                    <TriangleAlert className="size-4" /> Out of balance by{" "}
                    {money(bs.difference, currency)}. Check the trial balance on the General Ledger
                    page.
                  </p>
                )}
                <div className="grid gap-6 xl:grid-cols-2">
                  <StatementTable
                    currency={currency}
                    blocks={[
                      { kind: "section", section: bs.assets },
                      {
                        kind: "total",
                        label: "Total assets",
                        amount: bs.assets.total,
                        strong: true,
                      },
                    ]}
                  />
                  <StatementTable
                    currency={currency}
                    blocks={[
                      { kind: "section", section: bs.liabilities },
                      { kind: "section", section: bs.equity },
                      {
                        kind: "total",
                        label: "Profit to date (not yet closed)",
                        amount: bs.currentEarnings,
                      },
                      {
                        kind: "total",
                        label: "Total liabilities and equity",
                        amount: bs.totalLiabilitiesAndEquity,
                        strong: true,
                      },
                    ]}
                  />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
