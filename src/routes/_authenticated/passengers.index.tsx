import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookUser, CircleAlert, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge, type StatusTone } from "@/components/data-table/status-badge";
import { StatCard } from "@/components/dashboard-stats";
import { PageHeader } from "@/components/page-header";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  PASSPORT_STATE_LABELS,
  allPassengersQuery,
  passportState,
  type PassengerListRow,
  type PassportState,
} from "@/lib/passengers";

export const Route = createFileRoute("/_authenticated/passengers/")({
  head: () => pageHead("Passengers", "Every traveller and passport across your clients."),
  component: PassengersPage,
});

const STATE_TONE: Record<PassportState, StatusTone> = {
  missing: "neutral",
  expired: "danger",
  expiring: "warning",
  valid: "success",
};

function PassengersPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const passengers = useQuery(allPassengersQuery(orgId));
  const rows = passengers.data ?? [];
  const states = rows.map((r) => passportState(r.passport_expiry));
  const countOf = (s: PassportState) => states.filter((x) => x === s).length;

  return (
    <AppShell title="Passengers">
      <div className="space-y-6">
        <PageHeader
          title="Passengers"
          description="Everyone who travels on your tickets, visas and packages, with their passport status. Add a passenger from the client's page."
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard tone="blue" icon={Users} label="Passengers" value={rows.length}>
            Across all clients
          </StatCard>
          <StatCard tone="cyan" icon={ShieldCheck} label="Valid passports" value={countOf("valid")}>
            More than six months left
          </StatCard>
          <StatCard
            tone="orange"
            icon={CircleAlert}
            label="Expiring or expired"
            value={countOf("expiring") + countOf("expired")}
          >
            Renew before the next trip
          </StatCard>
          <StatCard
            tone="purple"
            icon={BookUser}
            label="No passport on file"
            value={countOf("missing")}
          >
            Add it before booking
          </StatCard>
        </div>
        <DataTable<PassengerListRow>
          rows={rows}
          isLoading={passengers.isLoading}
          error={passengers.error}
          getRowId={(r) => r.id}
          searchText={(r) =>
            `${r.full_name} ${r.passport_no ?? ""} ${r.client_name} ${r.client_code}`
          }
          searchPlaceholder="Search by name, passport or client"
          filters={[
            {
              id: "passport",
              label: "Passports",
              options: Object.entries(PASSPORT_STATE_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: (r) => passportState(r.passport_expiry),
            },
          ]}
          emptyText="No passengers yet. Add them from a client's page."
          columns={[
            {
              id: "name",
              header: "Passenger",
              primary: true,
              cell: (r) => (
                <span className="font-medium">
                  {r.title ? `${r.title} ` : ""}
                  {r.full_name}
                </span>
              ),
            },
            {
              id: "client",
              header: "Client",
              cell: (r) => (
                <Link
                  to="/clients/$clientId"
                  params={{ clientId: r.client_id }}
                  className="text-primary hover:underline"
                >
                  {r.client_name}
                </Link>
              ),
            },
            {
              id: "nationality",
              header: "Nationality",
              hideOnMobile: true,
              cell: (r) => r.nationality ?? "—",
            },
            {
              id: "passport",
              header: "Passport",
              cell: (r) => <span className="font-mono text-xs">{r.passport_no ?? "—"}</span>,
            },
            {
              id: "expiry",
              header: "Expires",
              cell: (r) => <span className="tabular-nums">{r.passport_expiry ?? "—"}</span>,
            },
            {
              id: "state",
              header: "Status",
              cell: (r) => {
                const s = passportState(r.passport_expiry);
                return (
                  <StatusBadge status={s} label={PASSPORT_STATE_LABELS[s]} tone={STATE_TONE[s]} />
                );
              },
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
