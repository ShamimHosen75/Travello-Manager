import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { ClientPaymentDialog } from "@/components/client-payment-dialog";
import { Badge } from "@/components/ui/badge";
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
import { money } from "@/lib/clients";
import { clientPaymentsQuery, invoiceBalancesQuery } from "@/lib/invoices";
import { METHOD_LABELS, SETTLEMENT_LABELS } from "@/lib/suppliers";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/payments/")({
  head: () => ({
    meta: [
      { title: "Client payments — Travello-Manager" },
      {
        name: "description",
        content:
          "Record money received from clients, apply it to invoices and see what is still outstanding.",
      },
      { property: "og:title", content: "Client payments — Travello-Manager" },
      {
        property: "og:description",
        content: "Receipts, invoice settlement and outstanding client balances.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaymentsPage,
});

function PaymentsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const payments = useQuery(clientPaymentsQuery(orgId));
  const balances = useQuery(invoiceBalancesQuery(orgId));

  const outstanding = (balances.data ?? []).filter((b) => b.balance > 0);
  const totalDue = outstanding.reduce((sum, b) => sum + b.balance, 0);

  return (
    <AppShell title="Client payments">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Money in</h2>
            <p className="text-sm text-muted-foreground">
              {outstanding.length} unpaid invoice{outstanding.length === 1 ? "" : "s"} worth{" "}
              {money(totalDue, currency)}
            </p>
          </div>
          {orgId && can(membership, "payment.create") && (
            <div className="ml-auto">
              <ClientPaymentDialog orgId={orgId} currency={currency} />
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Outstanding invoices</CardTitle>
            <CardDescription>Posted invoices with money still to come in.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {balances.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-24 w-full" />
              </div>
            ) : outstanding.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                Nothing outstanding — every posted invoice is paid.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {outstanding.map((b) => (
                    <TableRow key={b.invoice_id}>
                      <TableCell className="font-medium">{b.invoice_no}</TableCell>
                      <TableCell>{b.invoice_date}</TableCell>
                      <TableCell>{b.due_date ?? "—"}</TableCell>
                      <TableCell className="text-right">{money(b.grand_total, currency)}</TableCell>
                      <TableCell className="text-right">{money(b.paid, currency)}</TableCell>
                      <TableCell className="text-right">{money(b.balance, currency)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{SETTLEMENT_LABELS[b.payment_status]}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Receipts</CardTitle>
            <CardDescription>Every payment received from a client.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {payments.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (payments.data ?? []).length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No receipts recorded yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Into</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(payments.data ?? []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.payment_no}</TableCell>
                      <TableCell>{p.clients?.name ?? "—"}</TableCell>
                      <TableCell>{p.received_at}</TableCell>
                      <TableCell>{p.financial_accounts?.name ?? "—"}</TableCell>
                      <TableCell>{METHOD_LABELS[p.method]}</TableCell>
                      <TableCell>{p.reference ?? "—"}</TableCell>
                      <TableCell className="text-right">{money(p.amount, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
