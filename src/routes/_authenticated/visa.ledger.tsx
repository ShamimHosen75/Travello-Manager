import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { VisaBillDialog } from "@/components/visa-bill-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { VISA_STATUS_LABELS, visaLedgerQuery } from "@/lib/visa";

export const Route = createFileRoute("/_authenticated/visa/ledger")({
  head: () => ({
    meta: [
      { title: "Visa ledger — Travello-Manager" },
      {
        name: "description",
        content:
          "Every visa application with its cost, supplier bill, customer invoice, money received and amount still due.",
      },
      { property: "og:title", content: "Visa ledger — Travello-Manager" },
      {
        property: "og:description",
        content: "Visa money view: costs, supplier bills, invoices and outstanding dues.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VisaLedgerPage,
});

function VisaLedgerPage() {
  const [search, setSearch] = useState("");
  const [billing, setBilling] = useState(false);
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");
  const ledger = useQuery(visaLedgerQuery(orgId, search));

  const rows = ledger.data ?? [];
  const totals = rows.reduce(
    (acc, r) => ({
      sales: acc.sales + Number(r.selling_price),
      cost: acc.cost + Number(r.supplier_cost),
      due: acc.due + Number(r.client_due),
    }),
    { sales: 0, cost: 0, due: 0 },
  );

  return (
    <AppShell title="Visa ledger">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            placeholder="Search application, country, client or supplier"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="ml-auto flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/visa">Applications</Link>
            </Button>
            {orgId && can(membership, "supplier.manage") && (
              <Button onClick={() => setBilling(true)}>
                <Receipt className="mr-2 h-4 w-4" /> Bill visa costs
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Visa sales in view</CardDescription>
              <CardTitle className="text-xl">{money(totals.sales, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Supplier cost in view</CardDescription>
              <CardTitle className="text-xl">{money(totals.cost, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Still due from clients</CardDescription>
              <CardTitle className="text-xl">{money(totals.due, currency)}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {ledger.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : ledger.error ? (
          <p className="text-sm text-destructive">
            We could not load the ledger. Please refresh and try again.
          </p>
        ) : rows.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Nothing to show yet</CardTitle>
              <CardDescription>
                Record a visa application and it appears here with its cost, bill and invoice.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Application</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sale</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    {showProfit && <TableHead className="text-right">Profit</TableHead>}
                    <TableHead>Supplier bill</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead className="text-right">Received</TableHead>
                    <TableHead className="text-right">Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.application_id}>
                      <TableCell className="font-medium">
                        <Link
                          to="/visa/$applicationId"
                          params={{ applicationId: r.application_id }}
                          className="hover:underline"
                        >
                          {r.application_no}
                        </Link>
                      </TableCell>
                      <TableCell>{r.client_name}</TableCell>
                      <TableCell>{r.country}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{VISA_STATUS_LABELS[r.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {money(r.selling_price, currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {money(r.supplier_cost, currency)}
                      </TableCell>
                      {showProfit && (
                        <TableCell className="text-right">{money(r.profit, currency)}</TableCell>
                      )}
                      <TableCell>
                        {r.supplier_bill_no ? (
                          <span>
                            {r.supplier_bill_no}
                            <span className="text-muted-foreground">
                              {" "}
                              · {r.supplier_payment_status ?? "—"}
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Not billed</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.invoice_no ? (
                          <Link
                            to="/invoices/$invoiceId"
                            params={{ invoiceId: r.invoice_id! }}
                            className="hover:underline"
                          >
                            {r.invoice_no}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">Not invoiced</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{money(r.client_paid, currency)}</TableCell>
                      <TableCell className="text-right">{money(r.client_due, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      {orgId && (
        <VisaBillDialog
          orgId={orgId}
          currency={currency}
          open={billing}
          onClose={() => setBilling(false)}
        />
      )}
    </AppShell>
  );
}
