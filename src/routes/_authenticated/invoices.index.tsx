import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { NewInvoiceDialog } from "@/components/new-invoice-dialog";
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
import {
  INVOICE_STATUS_LABELS,
  invoiceListQuery,
  invoiceStatusVariant,
  settlementVariant,
} from "@/lib/invoices";
import { SETTLEMENT_LABELS } from "@/lib/suppliers";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/invoices/")({
  head: () => ({
    meta: [
      { title: "Invoices — Travello-Manager" },
      {
        name: "description",
        content:
          "Raise customer invoices from tickets, visas and packages, post them to your books and track what clients owe.",
      },
      { property: "og:title", content: "Invoices — Travello-Manager" },
      {
        property: "og:description",
        content: "Customer invoicing with posting, voiding and outstanding balances.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvoicesPage,
});

function InvoicesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const invoices = useQuery(invoiceListQuery(orgId, { search, status }));

  return (
    <AppShell title="Invoices">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            placeholder="Search invoice number or reference"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(INVOICE_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {orgId && can(membership, "invoice.create") && (
            <div className="ml-auto">
              <NewInvoiceDialog orgId={orgId} currency={currency} />
            </div>
          )}
        </div>

        {invoices.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : invoices.error ? (
          <p className="text-sm text-destructive">
            We could not load your invoices. Please refresh and try again.
          </p>
        ) : (invoices.data ?? []).length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No invoices yet</CardTitle>
              <CardDescription>
                Create an invoice to bill a client for the tickets, visas and packages you have
                already sold them.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(invoices.data ?? []).map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">
                        <Link
                          to="/invoices/$invoiceId"
                          params={{ invoiceId: inv.id }}
                          className="hover:underline"
                        >
                          {inv.invoice_no}
                        </Link>
                      </TableCell>
                      <TableCell>{inv.clients?.name ?? "—"}</TableCell>
                      <TableCell>{inv.invoice_date}</TableCell>
                      <TableCell>{inv.due_date ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        {money(inv.grand_total, currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={invoiceStatusVariant(inv.status)}>
                          {INVOICE_STATUS_LABELS[inv.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={settlementVariant(inv.payment_status)}>
                          {SETTLEMENT_LABELS[inv.payment_status]}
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
