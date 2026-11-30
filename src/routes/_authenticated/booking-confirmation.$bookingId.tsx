import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, CalendarDays, Check, Plane, Ticket } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BOOKING_STATUS_LABELS,
  bookingQuery,
  bookingStatusVariant,
  bookingTicketQuery,
} from "@/lib/bookings";
import { money } from "@/lib/clients";
import { membershipQuery } from "@/lib/org";
import { CABIN_LABELS, TRIP_LABELS } from "@/lib/tickets";

export const Route = createFileRoute("/_authenticated/booking-confirmation/$bookingId")({
  head: () => ({
    meta: [
      { title: "Booking confirmation — Travello-Manager" },
      {
        name: "description",
        content:
          "Flight and hotel booking details, travel dates, ticket link, and booking progress.",
      },
      { property: "og:title", content: "Booking confirmation — Travello-Manager" },
      {
        property: "og:description",
        content: "Review the flight, hotel stay, ticket, and current booking status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingConfirmationPage,
});

function DateValue({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-sm font-medium">{value || "Not provided"}</p>
    </div>
  );
}

function BookingConfirmationPage() {
  const { bookingId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const booking = useQuery(bookingQuery(orgId, bookingId));
  const ticket = useQuery(bookingTicketQuery(orgId, bookingId));
  const b = booking.data;
  const currency = b?.currency ?? membership?.organization.base_currency ?? "BDT";

  return (
    <AppShell title="Booking confirmation">
      {loadingMembership || booking.isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : !b ? (
        <Card>
          <CardHeader>
            <CardTitle>Booking not found</CardTitle>
            <CardDescription>
              This booking is unavailable or belongs to another agency.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/bookings">Back to bookings</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="mx-auto w-full max-w-4xl space-y-5">
          <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2 text-primary">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary/10">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-medium">Booking record saved</span>
              </div>
              <h2 className="break-words text-2xl font-semibold">Trip confirmation</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Booking {b.booking_no} · {b.clients?.name ?? "Client"}
                {b.passengers?.full_name ? ` · ${b.passengers.full_name}` : ""}
              </p>
            </div>
            <Badge className="w-fit shrink-0" variant={bookingStatusVariant(b.status)}>
              {BOOKING_STATUS_LABELS[b.status]}
            </Badge>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Plane className="size-4 text-primary" aria-hidden="true" /> Flight
                </CardTitle>
                <CardDescription>
                  {b.origin && b.destination
                    ? `${b.origin} → ${b.destination}`
                    : "Flight itinerary"}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-x-4 gap-y-5">
                <DateValue label="Airline" value={b.airline_name} />
                <DateValue label="PNR" value={b.pnr} />
                <DateValue label="Departure" value={b.departure_date} />
                <DateValue label="Return" value={b.return_date} />
                <DateValue label="Cabin class" value={CABIN_LABELS[b.cabin_class]} />
                <DateValue label="Trip type" value={TRIP_LABELS[b.trip_type]} />
                <div className="col-span-2 border-t pt-4">
                  <p className="text-xs text-muted-foreground">Passengers · quoted flight total</p>
                  <p className="mt-1 text-sm font-medium">
                    {b.pax} · {money(b.quoted_fare * b.pax, currency)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="size-4 text-primary" aria-hidden="true" /> Hotel stay
                </CardTitle>
                <CardDescription className="break-words">
                  {b.hotel_name || "No hotel added to this booking"}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-x-4 gap-y-5">
                <DateValue label="Check-in" value={b.hotel_check_in} />
                <DateValue label="Check-out" value={b.hotel_check_out} />
                <div className="col-span-2 flex items-start gap-2 border-t pt-4 text-sm">
                  <CalendarDays
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="text-muted-foreground">
                    Hotel details reflect the information recorded with this booking.
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Follow-up status</CardTitle>
              <CardDescription>Current progress from the booking lifecycle.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{BOOKING_STATUS_LABELS[b.status]}</p>
                  <p className="text-sm text-muted-foreground">
                    Last updated from the booking record; lifecycle changes remain in its history.
                  </p>
                </div>
              </div>
              {ticket.data ? (
                <Button asChild className="w-full shrink-0 sm:w-auto">
                  <Link to="/tickets/$ticketId" params={{ ticketId: ticket.data.id }}>
                    <Ticket className="mr-2 size-4" aria-hidden="true" />
                    Ticket {ticket.data.ticket_no}
                  </Link>
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {ticket.isLoading ? "Checking ticket…" : "Ticket not issued yet"}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link to="/bookings/$bookingId" params={{ bookingId: b.id }}>
                <ArrowLeft className="mr-2 size-4" aria-hidden="true" /> Booking record
              </Link>
            </Button>
            {ticket.data && (
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link to="/tickets/$ticketId" params={{ ticketId: ticket.data.id }}>
                  Open ticket
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
