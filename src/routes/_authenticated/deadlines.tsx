import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  AlarmClock,
  BookUser,
  CalendarClock,
  PlaneTakeoff,
  ReceiptText,
  Stamp,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/data-table/status-badge";
import { StatCard } from "@/components/dashboard-stats";
import { PageHeader } from "@/components/page-header";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DEADLINE_KIND_LABELS,
  URGENCY_LABELS,
  deadlinesQuery,
  urgencyOf,
  type DeadlineItem,
  type DeadlineKind,
  type Urgency,
} from "@/lib/deadlines";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { localDateISO } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/deadlines")({
  head: () =>
    pageHead("Deadlines", "Holds, departures, passports, invoices and visa decisions coming up."),
  component: DeadlinesPage,
});

const URGENCY_TONE: Record<Urgency, "danger" | "warning" | "info" | "neutral"> = {
  overdue: "danger",
  today: "warning",
  soon: "info",
  later: "neutral",
};

const KIND_ICON: Record<DeadlineKind, typeof AlarmClock> = {
  hold: CalendarClock,
  travel: PlaneTakeoff,
  passport: BookUser,
  invoice: ReceiptText,
  visa: Stamp,
};

function formatDate(date: string) {
  const hasTime = date.length > 10;
  return new Date(hasTime ? date : `${date}T00:00:00`).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(hasTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function DeadlinesPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const deadlines = useQuery(deadlinesQuery(orgId));
  const today = localDateISO();
  const [range, setRange] = useState<"all" | "week">("week");

  const rows = useMemo(() => {
    const all = deadlines.data ?? [];
    return range === "week" ? all.filter((d) => urgencyOf(d.date, today) !== "later") : all;
  }, [deadlines.data, range, today]);

  const count = (kind: DeadlineKind) => rows.filter((r) => r.kind === kind).length;
  const overdue = rows.filter((r) => urgencyOf(r.date, today) === "overdue").length;

  return (
    <AppShell title="Deadlines">
      <div className="space-y-6">
        <PageHeader
          title="Deadlines"
          description="Everything with a date that can slip: held bookings before their time limit, departures in the next 14 days, passports within six months of expiry, invoices due and visa decisions expected."
          actions={
            <ToggleGroup
              type="single"
              variant="outline"
              value={range}
              onValueChange={(v) => v && setRange(v as "all" | "week")}
            >
              <ToggleGroupItem value="week">Next 7 days</ToggleGroupItem>
              <ToggleGroupItem value="all">Everything</ToggleGroupItem>
            </ToggleGroup>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard tone="orange" icon={AlarmClock} label="Overdue" value={overdue}>
            Past their date and still open
          </StatCard>
          <StatCard tone="blue" icon={CalendarClock} label="Holds to ticket" value={count("hold")}>
            Before the airline releases the seat
          </StatCard>
          <StatCard tone="cyan" icon={PlaneTakeoff} label="Departures" value={count("travel")}>
            Live tickets flying soon
          </StatCard>
          <StatCard tone="purple" icon={BookUser} label="Passports" value={count("passport")}>
            Expired or under six months
          </StatCard>
          <StatCard tone="orange" icon={ReceiptText} label="Invoices due" value={count("invoice")}>
            With money still owed
          </StatCard>
        </div>
        <DataTable<DeadlineItem>
          rows={rows}
          isLoading={deadlines.isLoading}
          error={deadlines.error}
          getRowId={(r) => r.id}
          searchText={(r) => `${r.title} ${r.client} ${r.detail}`}
          searchPlaceholder="Search by client, PNR or number"
          filters={[
            {
              id: "kind",
              label: "Types",
              options: Object.entries(DEADLINE_KIND_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: (r) => r.kind,
            },
            {
              id: "urgency",
              label: "Urgencies",
              options: Object.entries(URGENCY_LABELS).map(([value, label]) => ({ value, label })),
              getValue: (r) => urgencyOf(r.date, today),
            },
          ]}
          emptyText="Nothing is due. Held bookings, departures, passports and invoices will show here as their dates come near."
          columns={[
            {
              id: "date",
              header: "When",
              cell: (r) => (
                <span className="whitespace-nowrap tabular-nums">{formatDate(r.date)}</span>
              ),
            },
            {
              id: "urgency",
              header: "Status",
              cell: (r) => {
                const u = urgencyOf(r.date, today);
                return <StatusBadge status={u} label={URGENCY_LABELS[u]} tone={URGENCY_TONE[u]} />;
              },
            },
            {
              id: "kind",
              header: "Type",
              cell: (r) => {
                const Icon = KIND_ICON[r.kind];
                return (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Icon className="size-4 text-muted-foreground" />
                    {DEADLINE_KIND_LABELS[r.kind]}
                  </span>
                );
              },
            },
            {
              id: "title",
              header: "Item",
              primary: true,
              cell: (r) => (
                <Link {...r.link} className="font-medium text-primary hover:underline">
                  {r.title}
                </Link>
              ),
            },
            { id: "client", header: "Client", cell: (r) => r.client },
            {
              id: "detail",
              header: "Detail",
              hideOnMobile: true,
              className: "text-muted-foreground",
              cell: (r) => r.detail,
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
