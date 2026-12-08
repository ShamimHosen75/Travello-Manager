import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, HandCoins, Hourglass, RotateCcw, Scale } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/data-table/status-badge";
import { StatCard } from "@/components/dashboard-stats";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/clients";
import { downloadCsv } from "@/lib/csv";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  CHANGE_TYPE_LABELS,
  SERVICE_LABELS,
  changesQuery,
  summariseChanges,
  type ChangeRow,
} from "@/lib/refunds";

export const Route = createFileRoute("/_authenticated/refunds")({
  head: () =>
    pageHead(
      "Refunds & changes",
      "Reissues, voids, cancellations and refunds across all services.",
    ),
  component: RefundsPage,
});

const TYPE_STATUS: Record<ChangeRow["type"], string> = {
  reissue: "reissued",
  void: "void",
  cancel: "cancelled",
  refund_request: "refund_requested",
  refund: "refunded",
};

function RefundsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const changes = useQuery(changesQuery(orgId));
  const rows = changes.data ?? [];
  const s = summariseChanges(rows);

  const exportCsv = () =>
    downloadCsv("refunds-and-changes.csv", [
      [
        "Date",
        "Service",
        "Change",
        "Reference",
        "Client",
        "Charged to client",
        "Refundable",
        "Penalty",
        "Service charge",
        "Profit change",
        "Notes",
      ],
      ...rows.map((r) => [
        r.date,
        SERVICE_LABELS[r.service],
        CHANGE_TYPE_LABELS[r.type],
        r.reference,
        r.client,
        r.customerCharge,
        r.refundable,
        r.penalty,
        r.serviceCharge,
        r.profitDelta,
        r.notes,
      ]),
    ]);

  return (
    <AppShell title="Refunds & changes">
      <div className="space-y-6">
        <PageHeader
          title="Refunds & changes"
          description="Every reissue, void, cancellation and refund recorded on tickets, visa applications and packages. Open a row to act on it from its own page."
          actions={
            <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
              <Download />
              Export CSV
            </Button>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard tone="blue" icon={RotateCcw} label="Changes recorded" value={s.count}>
            Across all services
          </StatCard>
          <StatCard tone="orange" icon={Hourglass} label="Refunds waiting" value={s.pendingRefunds}>
            Requested from the airline, not yet refunded
          </StatCard>
          <StatCard
            tone="purple"
            icon={HandCoins}
            label="Refundable to clients"
            value={money(s.refundable, currency)}
          >
            Total across these changes
          </StatCard>
          <StatCard
            tone="cyan"
            icon={Scale}
            label="Service charges earned"
            value={money(s.serviceCharge, currency)}
          >
            {money(s.penalty, currency)} in airline and embassy penalties
          </StatCard>
        </div>
        <DataTable<ChangeRow>
          rows={rows}
          isLoading={changes.isLoading}
          error={changes.error}
          getRowId={(r) => `${r.service}-${r.id}`}
          searchText={(r) => `${r.reference} ${r.client} ${r.notes ?? ""}`}
          searchPlaceholder="Search by ticket, application or client"
          filters={[
            {
              id: "service",
              label: "Services",
              options: Object.entries(SERVICE_LABELS).map(([value, label]) => ({ value, label })),
              getValue: (r) => r.service,
            },
            {
              id: "type",
              label: "Changes",
              options: Object.entries(CHANGE_TYPE_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: (r) => r.type,
            },
          ]}
          emptyText="No reissues, voids, cancellations or refunds yet. They appear here when recorded on a ticket, visa or package."
          columns={[
            {
              id: "date",
              header: "Date",
              cell: (r) => <span className="whitespace-nowrap tabular-nums">{r.date}</span>,
            },
            {
              id: "reference",
              header: "Reference",
              primary: true,
              cell: (r) => (
                <Link {...r.link} className="font-medium text-primary hover:underline">
                  {r.reference}
                </Link>
              ),
            },
            { id: "service", header: "Service", cell: (r) => SERVICE_LABELS[r.service] },
            {
              id: "type",
              header: "Change",
              cell: (r) => (
                <StatusBadge status={TYPE_STATUS[r.type]} label={CHANGE_TYPE_LABELS[r.type]} />
              ),
            },
            { id: "client", header: "Client", cell: (r) => r.client },
            {
              id: "charge",
              header: "Charged",
              align: "right",
              cell: (r) => money(r.customerCharge, currency),
            },
            {
              id: "refundable",
              header: "Refundable",
              align: "right",
              cell: (r) => money(r.refundable, currency),
            },
            {
              id: "profit",
              header: "Profit change",
              align: "right",
              hideOnMobile: true,
              cell: (r) => (
                <span className={r.profitDelta < 0 ? "text-destructive" : ""}>
                  {money(r.profitDelta, currency)}
                </span>
              ),
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
