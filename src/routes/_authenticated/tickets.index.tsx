import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NewTicketDialog } from "@/components/new-ticket-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import {
  CABIN_LABELS,
  STATUS_LABELS,
  statusVariant,
  ticketListQuery,
  type TicketStatus,
} from "@/lib/tickets";

export const Route = createFileRoute("/_authenticated/tickets/")({
  head: () => ({
    meta: [
      { title: "Air Tickets — Travello-Manager" },
      {
        name: "description",
        content:
          "Issue, reissue, void, cancel and refund air tickets with server-calculated supplier cost and profit.",
      },
      { property: "og:title", content: "Air Tickets — Travello-Manager" },
      {
        property: "og:description",
        content: "Full air ticket lifecycle with pricing, airline, cabin class and booking status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TicketsPage,
});

function TicketsPage() {
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | TicketStatus>("all");

  const tickets = useQuery(ticketListQuery(orgId, { search, status }));

  return (
    <AppShell title="Air Tickets">
      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>Air tickets</CardTitle>
            <CardDescription>
              Every ticket keeps its full history — reissues, voids, cancellations and refunds are
              added, never overwritten.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search tickets"
                placeholder="Ticket no, PNR, airline, route…"
                className="pl-8 sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as "all" | TicketStatus)}>
              <SelectTrigger className="sm:w-44" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {orgId && can(membership, "ticket.create") && (
              <NewTicketDialog orgId={orgId} currency={currency} />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingMembership || tickets.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : tickets.error ? (
            <p className="text-sm text-destructive">
              We could not load your tickets. Please refresh and try again.
            </p>
          ) : (tickets.data ?? []).length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">
                {search || status !== "all" ? "No tickets match those filters." : "No tickets yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search || status !== "all"
                  ? "Try a different search or status."
                  : "Record your first ticket to start tracking sales and profit."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="hidden lg:table-cell">Airline / class</TableHead>
                    <TableHead className="hidden md:table-cell">Route</TableHead>
                    <TableHead className="hidden md:table-cell">Travel</TableHead>
                    <TableHead className="text-right">Selling</TableHead>
                    {showProfit && <TableHead className="text-right">Profit</TableHead>}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.data!.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Link
                          to="/tickets/$ticketId"
                          params={{ ticketId: t.id }}
                          className="font-mono text-xs font-medium underline-offset-4 hover:underline"
                        >
                          {t.ticket_no}
                        </Link>
                        {t.pnr && (
                          <span className="block text-xs text-muted-foreground">{t.pnr}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        <Link
                          to="/clients/$clientId"
                          params={{ clientId: t.client_id }}
                          className="underline-offset-4 hover:underline"
                        >
                          {t.clients?.name ?? "—"}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">
                        {t.airline_name ?? t.airline_iata ?? "—"}
                        <span className="block text-xs text-muted-foreground">
                          {CABIN_LABELS[t.cabin_class]}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {t.origin && t.destination ? `${t.origin} → ${t.destination}` : "—"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {t.departure_date ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {money(t.selling_price, t.currency || currency)}
                      </TableCell>
                      {showProfit && (
                        <TableCell className="text-right font-mono text-xs">
                          {money(t.profit, t.currency || currency)}
                        </TableCell>
                      )}
                      <TableCell>
                        <Badge variant={statusVariant(t.status)}>{STATUS_LABELS[t.status]}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
