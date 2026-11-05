import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { BookingLifecycleDialog } from "@/components/booking-lifecycle-dialog";
import { IssueTicketDialog } from "@/components/issue-ticket-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BOOKING_ACTION_LABELS,
  BOOKING_STATUS_LABELS,
  BOOKING_TXN_LABELS,
  allowedBookingActions,
  bookingHistoryQuery,
  bookingPermission,
  bookingQuery,
  bookingStatusVariant,
  bookingTicketQuery,
  canIssueTicket,
  type BookingAction,
} from "@/lib/bookings";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { CABIN_LABELS, TRIP_LABELS } from "@/lib/tickets";

export const Route = createFileRoute("/_authenticated/bookings/$bookingId")({
  head: () => ({
    meta: [
      { title: "Booking details — Travello-Manager" },
      {
        name: "description",
        content:
          "Flight booking details, hold deadline and the unchangeable history of every step taken.",
      },
      { property: "og:title", content: "Booking details — Travello-Manager" },
      {
        property: "og:description",
        content: "Passenger, flight, hold deadline and history of a flight booking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingDetailPage,
});

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value ?? "—"}</dd>
    </div>
  );
}

function BookingDetailPage() {
  const { bookingId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";

  const booking = useQuery(bookingQuery(orgId, bookingId));
  const history = useQuery(bookingHistoryQuery(orgId, bookingId));
  const ticket = useQuery(bookingTicketQuery(orgId, bookingId));
  const [action, setAction] = useState<BookingAction | null>(null);
  const [issuing, setIssuing] = useState(false);

  const b = booking.data;
  const actions = b
    ? allowedBookingActions(b.status).filter((a) => can(membership, bookingPermission(a)))
    : [];
  const showIssue = !!b && canIssueTicket(b.status) && can(membership, "ticket.create");

  return (
    <AppShell title={b ? `Booking ${b.booking_no}` : "Booking"}>
      {loadingMembership || booking.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !b ? (
        <Card>
          <CardHeader>
            <CardTitle>Booking not found</CardTitle>
            <CardDescription>
              It may belong to another agency, or the link is out of date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/bookings">Back to bookings</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <CardTitle className="flex items-center gap-3">
                  {b.booking_no}
                  <Badge variant={bookingStatusVariant(b.status)}>
                    {BOOKING_STATUS_LABELS[b.status]}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {b.clients?.name ?? "Client"}
                  {b.passengers?.full_name ? ` · ${b.passengers.full_name}` : ""}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link
                    to="/booking-confirmation/$bookingId"
                    params={{ bookingId: b.id }}
                  >
                    Confirmation page
                  </Link>
                </Button>
                {showIssue && (
                  <Button onClick={() => setIssuing(true)}>Issue ticket</Button>
                )}
                {actions.map((a) => (
                  <Button key={a} variant="outline" onClick={() => setAction(a)}>
                    {BOOKING_ACTION_LABELS[a]}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <Field label="Airline" value={b.airline_name} />
                <Field label="PNR" value={b.pnr} />
                <Field label="Booking channel" value={b.gds} />
                <Field
                  label="Route"
                  value={b.origin && b.destination ? `${b.origin} → ${b.destination}` : null}
                />
                <Field label="Class" value={CABIN_LABELS[b.cabin_class]} />
                <Field label="Trip" value={TRIP_LABELS[b.trip_type]} />
                <Field label="Passengers" value={b.pax} />
                <Field label="Booked on" value={b.booking_date} />
                <Field label="Departure" value={b.departure_date} />
                <Field label="Return" value={b.return_date} />
                <Field label="Hotel" value={b.hotel_name} />
                <Field label="Hotel check-in" value={b.hotel_check_in} />
                <Field label="Hotel check-out" value={b.hotel_check_out} />
                <Field
                  label="Hold expires"
                  value={b.hold_deadline ? new Date(b.hold_deadline).toLocaleString() : null}
                />
                <Field
                  label="Quoted total"
                  value={money(b.quoted_fare * b.pax, currency)}
                />
                <Field
                  label="Estimated cost"
                  value={money(b.estimated_cost * b.pax, currency)}
                />
                <Field
                  label="Ticket"
                  value={
                    ticket.data ? (
                      <Link
                        to="/tickets/$ticketId"
                        params={{ ticketId: ticket.data.id }}
                        className="hover:underline"
                      >
                        {ticket.data.ticket_no}
                      </Link>
                    ) : null
                  }
                />
                <Field label="Remarks" value={b.remarks} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>
                Every step is kept for the record and can never be edited or removed.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {history.isLoading ? (
                <Skeleton className="m-6 h-24" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Step</TableHead>
                      <TableHead>From</TableHead>
                      <TableHead>To</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(history.data ?? []).map((h) => (
                      <TableRow key={h.id}>
                        <TableCell>{h.txn_date}</TableCell>
                        <TableCell>{BOOKING_TXN_LABELS[h.txn_type]}</TableCell>
                        <TableCell>
                          {h.from_status ? BOOKING_STATUS_LABELS[h.from_status] : "—"}
                        </TableCell>
                        <TableCell>{BOOKING_STATUS_LABELS[h.to_status]}</TableCell>
                        <TableCell className="text-muted-foreground">{h.notes ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {orgId && (
            <>
              <BookingLifecycleDialog
                orgId={orgId}
                bookingId={b.id}
                bookingNo={b.booking_no}
                action={action}
                onClose={() => setAction(null)}
              />
              <IssueTicketDialog
                orgId={orgId}
                booking={b}
                currency={currency}
                open={issuing}
                onClose={() => setIssuing(false)}
              />
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
