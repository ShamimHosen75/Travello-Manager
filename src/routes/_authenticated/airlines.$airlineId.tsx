import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AirlineFareDialog } from "@/components/airline-fare-dialog";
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
import { airlineFaresQuery, airlineQuery } from "@/lib/airlines";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { CABIN_LABELS, TRIP_LABELS, ticketListQuery } from "@/lib/tickets";

export const Route = createFileRoute("/_authenticated/airlines/$airlineId")({
  head: () => ({
    meta: [
      { title: "Airline — Travello-Manager" },
      {
        name: "description",
        content: "Airline details, standard route fares and the tickets sold on this airline.",
      },
      { property: "og:title", content: "Airline — Travello-Manager" },
      {
        property: "og:description",
        content: "Save standard route fares so ticket pricing stays consistent for this airline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AirlineDetailPage,
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}

function AirlineDetailPage() {
  const { airlineId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canManage = can(membership, "supplier.manage");
  const [fareOpen, setFareOpen] = useState(false);

  const airline = useQuery(airlineQuery(orgId, airlineId));
  const fares = useQuery(airlineFaresQuery(orgId, airlineId));
  const tickets = useQuery(ticketListQuery(orgId, { search: "", status: "all" }));
  const airlineTickets = (tickets.data ?? [])
    .filter((t) => t.airline_id === airlineId)
    .slice(0, 25);

  const a = airline.data;

  return (
    <AppShell title={a ? a.name : "Airline"}>
      {loadingMembership || airline.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : !a ? (
        <Card>
          <CardHeader>
            <CardTitle>Airline not found</CardTitle>
            <CardDescription>
              This airline does not exist, or it belongs to another agency.{" "}
              <Link to="/airlines" className="underline">
                Back to airlines
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>{a.name}</CardTitle>
                <CardDescription className="font-mono text-xs">
                  {a.iata_code ?? "no code"}
                </CardDescription>
              </div>
              <Badge variant={a.is_active ? "secondary" : "outline"}>
                {a.is_active ? "active" : "inactive"}
              </Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Airline code" value={a.iata_code ?? "—"} />
              <Field label="Three-letter code" value={a.icao_code ?? "—"} />
              <Field label="Country" value={a.country ?? "—"} />
              <Field label="Usually bought from" value={a.suppliers?.name ?? "—"} />
              {a.notes && <Field label="Notes" value={a.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Standard fares</CardTitle>
                <CardDescription>
                  These prices fill in automatically when someone books this airline on the same
                  route and class.
                </CardDescription>
              </div>
              {canManage && (
                <Button size="sm" onClick={() => setFareOpen(true)}>
                  <Plus className="mr-1 h-4 w-4" /> Add fare
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {fares.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (fares.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No standard fares saved yet for this airline.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Route</TableHead>
                        <TableHead className="hidden md:table-cell">Class</TableHead>
                        <TableHead className="hidden md:table-cell">Trip</TableHead>
                        <TableHead className="text-right">Base fare</TableHead>
                        <TableHead className="text-right">Tax</TableHead>
                        <TableHead className="text-right">Fee</TableHead>
                        <TableHead className="text-right">Selling price</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fares.data!.map((f) => (
                        <TableRow key={f.id}>
                          <TableCell className="font-mono text-xs">
                            {f.origin} → {f.destination}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {CABIN_LABELS[f.cabin_class]}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {TRIP_LABELS[f.trip_type]}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(f.supplier_base_fare, f.currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(f.supplier_tax, f.currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(f.supplier_fee, f.currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(f.selling_price, f.currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent tickets</CardTitle>
              <CardDescription>The latest tickets sold on this airline.</CardDescription>
            </CardHeader>
            <CardContent>
              {tickets.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : airlineTickets.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No tickets recorded on this airline yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ticket</TableHead>
                        <TableHead className="hidden md:table-cell">Route</TableHead>
                        <TableHead className="hidden md:table-cell">Issued</TableHead>
                        <TableHead className="text-right">Selling price</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {airlineTickets.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="font-mono text-xs">
                            <Link
                              to="/tickets/$ticketId"
                              params={{ ticketId: t.id }}
                              className="underline-offset-4 hover:underline"
                            >
                              {t.ticket_no}
                            </Link>
                          </TableCell>
                          <TableCell className="hidden md:table-cell font-mono text-xs">
                            {t.origin ?? "—"} → {t.destination ?? "—"}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {t.issue_date}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(t.selling_price, currency)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{t.status}</Badge>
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
            <AirlineFareDialog
              orgId={orgId}
              airlineId={a.id}
              airlineName={a.name}
              open={fareOpen}
              onClose={() => setFareOpen(false)}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
