import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NewAirlineDialog } from "@/components/new-airline-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { airlineFaresQuery, airlinesQuery } from "@/lib/airlines";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/airlines/")({
  head: () => ({
    meta: [
      { title: "Airlines — Travello-Manager" },
      {
        name: "description",
        content:
          "Airline register with codes, default suppliers and standard route fares for ticketing.",
      },
      { property: "og:title", content: "Airlines — Travello-Manager" },
      {
        property: "og:description",
        content:
          "Keep airline names, codes and standard route fares consistent across every ticket.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AirlinesPage,
});

function AirlinesPage() {
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const [search, setSearch] = useState("");

  const airlines = useQuery(airlinesQuery(orgId, search));
  const fares = useQuery(airlineFaresQuery(orgId));

  const fareCount = (airlineId: string) =>
    (fares.data ?? []).filter((f) => f.airline_id === airlineId).length;

  return (
    <AppShell title="Airlines">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Airline register</CardTitle>
            <CardDescription>
              Pick airlines from this list when booking, so names, codes and usual fares stay the
              same on every ticket.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search airlines"
                placeholder="Search name, code, country…"
                className="pl-8 sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {orgId && can(membership, "supplier.manage") && <NewAirlineDialog orgId={orgId} />}
          </div>
        </CardHeader>
        <CardContent>
          {loadingMembership || airlines.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : airlines.error ? (
            <p className="text-sm text-destructive">
              We could not load your airlines. Please refresh and try again.
            </p>
          ) : (airlines.data ?? []).length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">
                {search ? "No airlines match that search." : "No airlines yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "Try a different name, code or country."
                  : "Add the airlines you sell so ticket entry stays consistent."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Code</TableHead>
                    <TableHead>Airline</TableHead>
                    <TableHead className="hidden md:table-cell">Country</TableHead>
                    <TableHead className="hidden md:table-cell">Bought from</TableHead>
                    <TableHead className="text-right">Saved fares</TableHead>
                    <TableHead className="w-20">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {airlines.data!.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono text-xs">{a.iata_code ?? "—"}</TableCell>
                      <TableCell>
                        <Link
                          to="/airlines/$airlineId"
                          params={{ airlineId: a.id }}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {a.name}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {a.country ?? "—"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {a.suppliers?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {fares.isLoading ? "…" : fareCount(a.id)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={a.is_active ? "secondary" : "outline"}>
                          {a.is_active ? "active" : "inactive"}
                        </Badge>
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
