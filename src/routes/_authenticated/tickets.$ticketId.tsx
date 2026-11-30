import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { TicketLifecycleDialog } from "@/components/ticket-lifecycle-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BOOKING_STATUS_LABELS, bookingStatusVariant } from "@/lib/bookings";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import {
  ACTION_LABELS,
  CABIN_LABELS,
  STATUS_LABELS,
  TRIP_LABELS,
  TXN_LABELS,
  allowedActions,
  statusVariant,
  ticketHistoryQuery,
  ticketQuery,
  type TicketAction,
} from "@/lib/tickets";

export const Route = createFileRoute("/_authenticated/tickets/$ticketId")({
  head: () => ({
    meta: [
      { title: "Ticket details — Travello-Manager" },
      {
        name: "description",
        content:
          "Ticket pricing, airline, cabin class, booking status and complete lifecycle history.",
      },
      { property: "og:title", content: "Ticket details — Travello-Manager" },
      {
        property: "og:description",
        content: "Reissue, void, cancel or refund a ticket while keeping the full audit trail.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TicketDetailPage,
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}

function TicketDetailPage() {
  const { ticketId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const showProfit = can(membership, "report.view_profit");
  const [action, setAction] = useState<TicketAction | null>(null);

  const ticket = useQuery(ticketQuery(orgId, ticketId));
  const history = useQuery(ticketHistoryQuery(orgId, ticketId));

  const t = ticket.data;
  const currency = t?.currency || membership?.organization.base_currency || "BDT";

  const permitted: Record<TicketAction, boolean> = {
    reissue: can(membership, "ticket.update"),
    void: can(membership, "ticket.cancel"),
    cancel: can(membership, "ticket.cancel"),
    refund_request: can(membership, "ticket.refund"),
    refund: can(membership, "ticket.refund"),
  };
  const actions = t ? allowedActions(t.status).filter((a) => permitted[a]) : [];

  return (
    <AppShell title={t ? `Ticket ${t.ticket_no}` : "Ticket"}>
      {loadingMembership || ticket.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : !t ? (
        <Card>
          <CardHeader>
            <CardTitle>Ticket not found</CardTitle>
            <CardDescription>
              This ticket does not exist, or it belongs to another agency.{" "}
              <Link to="/tickets" className="underline">
                Back to tickets
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="font-mono">{t.ticket_no}</CardTitle>
                <CardDescription>
                  {t.clients ? (
                    <Link
                      to="/clients/$clientId"
                      params={{ clientId: t.client_id }}
                      className="underline underline-offset-4"
                    >
                      {t.clients.name}
                    </Link>
                  ) : (
                    "—"
                  )}
                  {t.passengers ? ` · ${t.passengers.full_name}` : ""}
                </CardDescription>
              </div>
              <Badge variant={statusVariant(t.status)}>{STATUS_LABELS[t.status]}</Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Field label="PNR" value={t.pnr ?? "—"} />
              <Field
                label="Airline"
                value={[t.airline_name, t.airline_iata].filter(Boolean).join(" · ") || "—"}
              />
              <Field label="Class" value={CABIN_LABELS[t.cabin_class]} />
              <Field
                label="Route"
                value={t.origin && t.destination ? `${t.origin} → ${t.destination}` : "—"}
              />
              <Field label="Trip type" value={TRIP_LABELS[t.trip_type]} />
              <Field label="Booking channel" value={t.gds ?? "—"} />
              <Field label="Issued" value={t.issue_date} />
              <Field label="Departure" value={t.departure_date ?? "—"} />
              <Field label="Return" value={t.return_date ?? "—"} />
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Booking</p>
                {t.bookings ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Link
                      to="/bookings/$bookingId"
                      params={{ bookingId: t.bookings.id }}
                      className="font-mono underline underline-offset-4"
                    >
                      {t.bookings.booking_no}
                    </Link>
                    <Badge variant={bookingStatusVariant(t.bookings.status)}>
                      {BOOKING_STATUS_LABELS[t.bookings.status]}
                    </Badge>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Sold without a booking</p>
                )}
              </div>
              {t.bookings && (
                <>
                  <Field label="Booked on" value={t.bookings.booking_date} />
                  <Field
                    label="Quoted fare"
                    value={`${money(t.bookings.quoted_fare, currency)} · ${t.bookings.pax} pax`}
                  />
                </>
              )}
              {t.remarks && (
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Remarks</p>
                  <p className="text-sm">{t.remarks}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
              <CardDescription>
                Supplier cost and profit are calculated by the server.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                ["Supplier base fare", t.supplier_base_fare],
                ["Supplier tax", t.supplier_tax],
                ["Supplier fee", t.supplier_fee],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between">
                  <span className="text-muted-foreground">{label as string}</span>
                  <span className="font-mono text-xs">{money(value as number, currency)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-medium">
                <span>Supplier cost</span>
                <span className="font-mono text-xs">{money(t.supplier_cost, currency)}</span>
              </div>
              {[
                ["Service charge", t.service_charge],
                ["Discount", t.discount],
                ["Direct expense", t.direct_expense],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between">
                  <span className="text-muted-foreground">{label as string}</span>
                  <span className="font-mono text-xs">{money(value as number, currency)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-medium">
                <span>Selling price</span>
                <span className="font-mono text-xs">{money(t.selling_price, currency)}</span>
              </div>
              {showProfit && (
                <div className="flex justify-between font-semibold">
                  <span>Profit</span>
                  <span className="font-mono text-xs">{money(t.profit, currency)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Lifecycle history</CardTitle>
                <CardDescription>
                  Nothing here is ever edited or deleted — each change is a new record.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {actions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No further changes are possible for this ticket.
                  </p>
                ) : (
                  actions.map((a) => (
                    <Button
                      key={a}
                      size="sm"
                      variant={a === "refund" ? "default" : "outline"}
                      onClick={() => setAction(a)}
                    >
                      {ACTION_LABELS[a]}
                    </Button>
                  ))
                )}
              </div>
            </CardHeader>
            <CardContent>
              {history.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (history.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No history yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead className="hidden md:table-cell">Status</TableHead>
                        <TableHead className="text-right">Penalty</TableHead>
                        <TableHead className="text-right">Charged</TableHead>
                        <TableHead className="text-right">Refundable</TableHead>
                        {showProfit && <TableHead className="text-right">Profit change</TableHead>}
                        <TableHead className="hidden lg:table-cell">Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.data!.map((h) => (
                        <TableRow key={h.id}>
                          <TableCell className="text-sm">{h.txn_date}</TableCell>
                          <TableCell className="text-sm font-medium">
                            {TXN_LABELS[h.txn_type]}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                            {h.from_status ? `${STATUS_LABELS[h.from_status]} → ` : ""}
                            {STATUS_LABELS[h.to_status]}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(h.airline_penalty + h.supplier_fee, currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(h.customer_charge + h.agency_service_charge, currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(h.refundable_amount, currency)}
                          </TableCell>
                          {showProfit && (
                            <TableCell className="text-right font-mono text-xs">
                              {money(h.profit_delta, currency)}
                            </TableCell>
                          )}
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {h.notes ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {orgId && (
            <TicketLifecycleDialog
              orgId={orgId}
              ticketId={t.id}
              ticketNo={t.ticket_no}
              action={action}
              onClose={() => setAction(null)}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
