import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ClipboardList, Send, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/data-table/status-badge";
import { StatCard } from "@/components/dashboard-stats";
import { NewQuotationDialog } from "@/components/new-quotation-dialog";
import { PageHeader } from "@/components/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { money } from "@/lib/clients";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  QUOTE_SERVICE_LABELS,
  QUOTE_STATUS_LABELS,
  effectiveStatus,
  quotationsQuery,
  quoteTotal,
  type Quotation,
} from "@/lib/quotations";
import { localDateISO } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quotations/")({
  head: () => pageHead("Quotations", "Priced offers for clients that turn into bookings."),
  component: QuotationsPage,
});

function QuotationsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const quotations = useQuery(quotationsQuery(orgId));
  const navigate = useNavigate();
  const today = localDateISO();
  const rows = quotations.data ?? [];
  const status = (q: Quotation) => effectiveStatus(q, today);

  const open = rows.filter((q) => status(q) === "sent");
  const accepted = rows.filter((q) => status(q) === "accepted");
  const decided = rows.filter((q) => ["accepted", "declined", "expired"].includes(status(q)));
  const winRate = decided.length ? Math.round((accepted.length / decided.length) * 100) : null;
  const pipeline = open.reduce((s, q) => s + quoteTotal(q).total, 0);

  return (
    <AppShell title="Quotations">
      <div className="space-y-6">
        <PageHeader
          title="Quotations"
          description="Price a trip, send it to the client, and turn it into a booking once they say yes."
          meta={<SampleDataBadge />}
          actions={
            orgId && <NewQuotationDialog orgId={orgId} currency={currency} existing={rows} />
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard tone="blue" icon={Send} label="Waiting on clients" value={open.length}>
            Sent and still valid
          </StatCard>
          <StatCard
            tone="cyan"
            icon={TrendingUp}
            label="Value waiting"
            value={money(pipeline, currency)}
          >
            Total of sent quotations
          </StatCard>
          <StatCard tone="purple" icon={CheckCircle2} label="Accepted" value={accepted.length}>
            Ready to book
          </StatCard>
          <StatCard
            tone="orange"
            icon={ClipboardList}
            label="Win rate"
            value={winRate === null ? "—" : `${winRate}%`}
          >
            Of quotations with an answer
          </StatCard>
        </div>
        <DataTable<Quotation>
          rows={rows}
          isLoading={quotations.isLoading}
          error={quotations.error}
          getRowId={(q) => q.id}
          onRowClick={(q) =>
            navigate({ to: "/quotations/$quotationId", params: { quotationId: q.id } })
          }
          searchText={(q) => `${q.quote_no} ${q.client_name} ${q.title} ${q.destination}`}
          searchPlaceholder="Search quotations"
          filters={[
            {
              id: "status",
              label: "Statuses",
              options: Object.entries(QUOTE_STATUS_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: status,
            },
            {
              id: "service",
              label: "Services",
              options: Object.entries(QUOTE_SERVICE_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: (q) => q.service,
            },
          ]}
          emptyText="No quotations yet. Create one to price a trip for a client."
          columns={[
            {
              id: "no",
              header: "Quotation",
              primary: true,
              cell: (q) => (
                <Link
                  to="/quotations/$quotationId"
                  params={{ quotationId: q.id }}
                  className="font-medium text-primary hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {q.quote_no}
                </Link>
              ),
            },
            { id: "client", header: "Client", cell: (q) => q.client_name },
            {
              id: "title",
              header: "Trip",
              hideOnMobile: true,
              cell: (q) => <span className="line-clamp-1">{q.title}</span>,
            },
            { id: "service", header: "Service", cell: (q) => QUOTE_SERVICE_LABELS[q.service] },
            {
              id: "valid",
              header: "Valid until",
              cell: (q) => <span className="tabular-nums">{q.valid_until}</span>,
            },
            {
              id: "status",
              header: "Status",
              cell: (q) => (
                <StatusBadge status={status(q)} label={QUOTE_STATUS_LABELS[status(q)]} />
              ),
            },
            {
              id: "total",
              header: "Total",
              align: "right",
              cell: (q) => money(quoteTotal(q).total, currency),
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
