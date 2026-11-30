import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NewVisaDialog } from "@/components/new-visa-dialog";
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
import { VISA_STATUS_LABELS, visaListQuery, visaStatusVariant, type VisaStatus } from "@/lib/visa";

export const Route = createFileRoute("/_authenticated/visa/")({
  head: () => ({
    meta: [
      { title: "Visa Processing — Travello-Manager" },
      {
        name: "description",
        content:
          "Track visa applications from document collection to embassy decision, delivery, cancellation and refund.",
      },
      { property: "og:title", content: "Visa Processing — Travello-Manager" },
      {
        property: "og:description",
        content:
          "Full visa application lifecycle with fees, service charge and server-calculated profit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VisaPage,
});

function VisaPage() {
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | VisaStatus>("all");

  const applications = useQuery(visaListQuery(orgId, { search, status }));

  return (
    <AppShell title="Visa Processing">
      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>Visa applications</CardTitle>
            <CardDescription>
              Every step — submission, decision, delivery, cancellation and refund — is added to the
              application's history and never overwritten.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search visa applications"
                placeholder="Application no, country, type…"
                className="pl-8 sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as "all" | VisaStatus)}>
              <SelectTrigger className="sm:w-44" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(VISA_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {orgId && can(membership, "visa.create") && (
              <NewVisaDialog orgId={orgId} currency={currency} />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingMembership || applications.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : applications.error ? (
            <p className="text-sm text-destructive">
              We could not load your visa applications. Please refresh and try again.
            </p>
          ) : (applications.data ?? []).length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">
                {search || status !== "all"
                  ? "No applications match those filters."
                  : "No visa applications yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search || status !== "all"
                  ? "Try a different search or status."
                  : "Record your first application to start tracking the embassy pipeline."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Application</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="hidden md:table-cell">Country / type</TableHead>
                    <TableHead className="hidden lg:table-cell">Applied</TableHead>
                    <TableHead className="hidden lg:table-cell">Expected</TableHead>
                    <TableHead className="text-right">Selling</TableHead>
                    {showProfit && <TableHead className="text-right">Profit</TableHead>}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.data!.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <Link
                          to="/visa/$applicationId"
                          params={{ applicationId: v.id }}
                          className="font-mono text-xs font-medium underline-offset-4 hover:underline"
                        >
                          {v.application_no}
                        </Link>
                        {v.visa_number && (
                          <span className="block text-xs text-muted-foreground">
                            {v.visa_number}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        <Link
                          to="/clients/$clientId"
                          params={{ clientId: v.client_id }}
                          className="underline-offset-4 hover:underline"
                        >
                          {v.clients?.name ?? "—"}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {v.country}
                        <span className="block text-xs text-muted-foreground">
                          {v.visa_type ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {v.applied_date}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {v.expected_date ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {money(v.selling_price, v.currency || currency)}
                      </TableCell>
                      {showProfit && (
                        <TableCell className="text-right font-mono text-xs">
                          {money(v.profit, v.currency || currency)}
                        </TableCell>
                      )}
                      <TableCell>
                        <Badge variant={visaStatusVariant(v.status)}>
                          {VISA_STATUS_LABELS[v.status]}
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
