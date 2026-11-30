import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { NewSupplierDialog } from "@/components/new-supplier-dialog";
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
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { SUPPLIER_TYPE_LABELS, payablesQuery, suppliersQuery } from "@/lib/suppliers";

export const Route = createFileRoute("/_authenticated/suppliers/")({
  head: () => ({
    meta: [
      { title: "Suppliers — Travello-Manager" },
      {
        name: "description",
        content:
          "Airlines, GDS, visa, hotel and transport suppliers with bills and outstanding payables.",
      },
      { property: "og:title", content: "Suppliers — Travello-Manager" },
      {
        property: "og:description",
        content: "Track supplier bills, payments and payables linked to your ticket costs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SuppliersPage,
});

function SuppliersPage() {
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [search, setSearch] = useState("");

  const suppliers = useQuery(suppliersQuery(orgId, search));
  const payables = useQuery(payablesQuery(orgId));

  return (
    <AppShell title="Suppliers">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Supplier directory</CardTitle>
            <CardDescription>
              Airlines, GDS providers, visa agents, hotels, tour operators and transport partners.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search suppliers"
                placeholder="Search name, code, phone…"
                className="pl-8 sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {orgId && can(membership, "supplier.manage") && <NewSupplierDialog orgId={orgId} />}
          </div>
        </CardHeader>
        <CardContent>
          {loadingMembership || suppliers.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : suppliers.error ? (
            <p className="text-sm text-destructive">
              We could not load your suppliers. Please refresh and try again.
            </p>
          ) : (suppliers.data ?? []).length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">
                {search ? "No suppliers match that search." : "No suppliers yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "Try a different name, code or phone number."
                  : "Add the airlines and agents you buy from to start tracking what you owe."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="hidden md:table-cell">Contact</TableHead>
                    <TableHead className="text-right">Payable</TableHead>
                    <TableHead className="w-20">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.data!.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs">{s.supplier_code}</TableCell>
                      <TableCell>
                        <Link
                          to="/suppliers/$supplierId"
                          params={{ supplierId: s.id }}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {s.name}
                        </Link>
                        {s.contact_person && (
                          <span className="block text-xs text-muted-foreground">
                            {s.contact_person}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {SUPPLIER_TYPE_LABELS[s.type]}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {s.phone ?? s.email ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {payables.isLoading ? "…" : money(payables.data?.[s.id] ?? 0, currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.status === "active" ? "secondary" : "outline"}>
                          {s.status}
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
