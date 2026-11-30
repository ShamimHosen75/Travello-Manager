import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Receipt } from "lucide-react";
import { NewPackageDialog } from "@/components/new-package-dialog";
import { PackageBillDialog } from "@/components/package-bill-dialog";
import { Button } from "@/components/ui/button";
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
import { PACKAGE_STATUS_LABELS, packageListQuery, packageStatusVariant } from "@/lib/packages";

export const Route = createFileRoute("/_authenticated/packages/")({
  head: () => ({
    meta: [
      { title: "Tour packages — Travello-Manager" },
      {
        name: "description",
        content:
          "Umrah, Hajj and holiday package bookings with costs, selling price and the full booking lifecycle.",
      },
      { property: "og:title", content: "Tour packages — Travello-Manager" },
      {
        property: "og:description",
        content: "Package bookings from draft to completed, with costs and profit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PackagesPage,
});

function PackagesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");
  const packages = useQuery(packageListQuery(orgId, { search, status }));
  const [billing, setBilling] = useState(false);

  return (
    <AppShell title="Tour packages">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            placeholder="Search booking, name or destination"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(PACKAGE_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="ml-auto flex flex-wrap gap-2">
            {orgId && can(membership, "supplier.manage") && (
              <Button variant="outline" onClick={() => setBilling(true)}>
                <Receipt className="mr-2 h-4 w-4" /> Bill package costs
              </Button>
            )}
            {orgId && can(membership, "package.create") && (
              <NewPackageDialog orgId={orgId} currency={currency} />
            )}
          </div>
        </div>

        {packages.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : packages.error ? (
          <p className="text-sm text-destructive">
            We could not load your bookings. Please refresh and try again.
          </p>
        ) : (packages.data ?? []).length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No package bookings yet</CardTitle>
              <CardDescription>
                Record a package with its hotel, transport and other costs, then move it from draft
                to confirmed and completed as the trip progresses.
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
                    <TableHead>Package</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Travel</TableHead>
                    <TableHead className="text-right">Pax</TableHead>
                    <TableHead className="text-right">Selling price</TableHead>
                    {showProfit && <TableHead className="text-right">Profit</TableHead>}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(packages.data ?? []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        <Link
                          to="/packages/$packageId"
                          params={{ packageId: p.id }}
                          className="hover:underline"
                        >
                          {p.booking_no}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {p.title}
                        {p.destination ? (
                          <span className="text-muted-foreground"> · {p.destination}</span>
                        ) : null}
                      </TableCell>
                      <TableCell>{p.clients?.name ?? "—"}</TableCell>
                      <TableCell>
                        {p.start_date ?? "—"}
                        {p.end_date ? ` → ${p.end_date}` : ""}
                      </TableCell>
                      <TableCell className="text-right">{p.pax}</TableCell>
                      <TableCell className="text-right">
                        {money(p.selling_price, currency)}
                      </TableCell>
                      {showProfit && (
                        <TableCell className="text-right">{money(p.profit, currency)}</TableCell>
                      )}
                      <TableCell>
                        <Badge variant={packageStatusVariant(p.status)}>
                          {PACKAGE_STATUS_LABELS[p.status]}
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
      {orgId && (
        <PackageBillDialog
          orgId={orgId}
          currency={currency}
          open={billing}
          onClose={() => setBilling(false)}
        />
      )}
    </AppShell>
  );
}
