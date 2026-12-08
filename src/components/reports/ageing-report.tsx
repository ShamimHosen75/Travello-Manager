import { useMemo, useState } from "react";
import { DataTable, type DataColumn } from "@/components/data-table/data-table";
import { StatCard } from "@/components/dashboard-stats";
import { AsOfToolbar } from "@/components/reports/report-toolbar";
import { Skeleton } from "@/components/ui/skeleton";
import { AlarmClock, HandCoins, Users } from "lucide-react";
import { money } from "@/lib/clients";
import { downloadCsv } from "@/lib/csv";
import {
  AGEING_BUCKETS,
  AGEING_LABELS,
  buildAgeing,
  type AgeingRow,
  type OpenDocument,
} from "@/lib/reports";
import { localDateISO } from "@/lib/utils";

/** Shared body of the receivables and payables ageing reports. */
export function AgeingReport({
  docs,
  isLoading,
  error,
  currency,
  partyLabel,
  filename,
}: {
  docs: OpenDocument[] | undefined;
  isLoading: boolean;
  error: Error | null;
  currency: string;
  partyLabel: string;
  filename: string;
}) {
  const [asOf, setAsOf] = useState(() => localDateISO());
  const ageing = useMemo(() => buildAgeing(docs ?? [], asOf), [docs, asOf]);

  const columns: DataColumn<AgeingRow>[] = [
    { id: "party", header: partyLabel, primary: true, cell: (r) => r.party_name },
    { id: "docs", header: "Open", align: "right", hideOnMobile: true, cell: (r) => r.documents },
    ...AGEING_BUCKETS.map((b): DataColumn<AgeingRow> => ({
      id: b,
      header: AGEING_LABELS[b],
      align: "right",
      cell: (r) =>
        r[b] ? (
          <span className={b === "d90_plus" ? "font-medium text-destructive" : ""}>
            {money(r[b], currency)}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    })),
    {
      id: "total",
      header: "Total",
      align: "right",
      cell: (r) => <b>{money(r.total, currency)}</b>,
    },
  ];

  const exportCsv = () =>
    downloadCsv(`${filename}-${asOf}.csv`, [
      [partyLabel, "Open documents", ...AGEING_BUCKETS.map((b) => AGEING_LABELS[b]), "Total"],
      ...ageing.rows.map((r) => [
        r.party_name,
        r.documents,
        ...AGEING_BUCKETS.map((b) => r[b]),
        r.total,
      ]),
      ["Total", "", ...AGEING_BUCKETS.map((b) => ageing.totals[b]), ageing.grandTotal],
    ]);

  if (error)
    return <p className="text-sm text-destructive">Could not load the report: {error.message}</p>;

  return (
    <div className="space-y-6">
      <AsOfToolbar
        asOf={asOf}
        onChange={setAsOf}
        onExport={ageing.rows.length ? exportCsv : undefined}
      />
      {isLoading ? (
        <Skeleton className="h-28 w-full" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            tone="blue"
            icon={HandCoins}
            label="Outstanding"
            value={money(ageing.grandTotal, currency)}
          >
            Open posted documents
          </StatCard>
          <StatCard
            tone="orange"
            icon={AlarmClock}
            label="Overdue"
            value={money(ageing.overdue, currency)}
          >
            {money(ageing.totals.d90_plus, currency)} over 90 days
          </StatCard>
          <StatCard
            tone="purple"
            icon={Users}
            label={`${partyLabel}s owing`}
            value={ageing.rows.length}
          >
            With at least one open document
          </StatCard>
        </div>
      )}
      <AgeingBar totals={ageing.totals} total={ageing.grandTotal} />
      <DataTable
        rows={ageing.rows}
        columns={columns}
        isLoading={isLoading}
        getRowId={(r) => r.party_id}
        searchText={(r) => r.party_name}
        searchPlaceholder={`Search ${partyLabel.toLowerCase()}s`}
        emptyText="Nothing is outstanding. Every posted document is paid."
      />
    </div>
  );
}

const BAR_COLOURS: Record<(typeof AGEING_BUCKETS)[number], string> = {
  current: "bg-chart-5",
  d1_30: "bg-brand-cyan",
  d31_60: "bg-brand-orange",
  d61_90: "bg-brand-purple",
  d90_plus: "bg-destructive",
};

function AgeingBar({
  totals,
  total,
}: {
  totals: Record<(typeof AGEING_BUCKETS)[number], number>;
  total: number;
}) {
  if (!total) return null;
  return (
    <div className="space-y-2">
      <div
        className="flex h-3 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label="Share of the balance in each age band"
      >
        {AGEING_BUCKETS.map((b) =>
          totals[b] > 0 ? (
            <div
              key={b}
              className={BAR_COLOURS[b]}
              style={{ width: `${(totals[b] / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {AGEING_BUCKETS.map((b) => (
          <span key={b} className="inline-flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${BAR_COLOURS[b]}`} />
            {AGEING_LABELS[b]} {Math.round((totals[b] / total) * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}
