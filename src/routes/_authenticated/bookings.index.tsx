import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { NewBookingDialog } from "@/components/new-booking-dialog";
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
import {
  BOOKING_STATUS_LABELS,
  bookingListQuery,
  bookingStatusVariant,
} from "@/lib/bookings";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/bookings/")({
  head: () => ({
    meta: [
      { title: "Flight bookings — Travello-Manager" },
      {
        name: "description",
        content:
          "Held and confirmed flight bookings with PNR, hold deadline and one-click ticket issuing.",
      },
      { property: "og:title", content: "Flight bookings — Travello-Manager" },
      {
        property: "og:description",
        content: "Track inquiries, held seats and confirmed bookings before tickets are issued.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const bookings = useQuery(bookingListQuery(orgId, { search, status }));

  return (
    <AppShell title="Flight bookings">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            placeholder="Search booking, PNR, airline or route"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(BOOKING_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {orgId && can(membership, "ticket.create") && (
            <div className="ml-auto">
              <NewBookingDialog orgId={orgId} currency={currency} />
            </div>
          )}
        </div>

        {bookings.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : bookings.error ? (
          <p className="text-sm text-destructive">
            We could not load your bookings. Please refresh and try again.
          </p>
        ) : (bookings.data ?? []).length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No bookings yet</CardTitle>
              <CardDescription>
                Record a seat you are holding for a client, keep its hold deadline in view, then
                issue the ticket straight from the booking when the client pays.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Flight</TableHead>
                    <TableHead>Departure</TableHead>
                    <TableHead>Hold expires</TableHead>
                    <TableHead className="text-right">Pax</TableHead>
                    <TableHead className="text-right">Quoted total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(bookings.data ?? []).map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-medium">
                        <Link
                          to="/bookings/$bookingId"
                          params={{ bookingId: b.id }}
                          className="hover:underline"
                        >
                          {b.booking_no}
                        </Link>
                        {b.pnr ? (
                          <span className="text-muted-foreground"> · {b.pnr}</span>
                        ) : null}
                      </TableCell>
                      <TableCell>{b.clients?.name ?? "—"}</TableCell>
                      <TableCell>
                        {b.airline_name ?? "—"}
                        {b.origin && b.destination ? ` · ${b.origin} → ${b.destination}` : ""}
                      </TableCell>
                      <TableCell>{b.departure_date ?? "—"}</TableCell>
                      <TableCell>
                        {b.hold_deadline
                          ? new Date(b.hold_deadline).toLocaleString()
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">{b.pax}</TableCell>
                      <TableCell className="text-right">
                        {money(b.quoted_fare * b.pax, currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={bookingStatusVariant(b.status)}>
                          {BOOKING_STATUS_LABELS[b.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
