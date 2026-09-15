import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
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
import { money } from "@/lib/clients";
import {
  INVOICE_ITEM_LABELS,
  INVOICE_STATUS_LABELS,
  invoiceItemsQuery,
  invoiceQuery,
  invoiceStatusVariant,
  postInvoice,
  settlementVariant,
  voidInvoice,
} from "@/lib/invoices";
import { SETTLEMENT_LABELS } from "@/lib/suppliers";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/invoices/$invoiceId")({
  head: () => ({
    meta: [
      { title: "Invoice — Travello-Manager" },
      {
        name: "description",
        content: "Invoice lines, totals, posting to your books and payment status.",
      },
      { property: "og:title", content: "Invoice — Travello-Manager" },
      {
        property: "og:description",
        content: "Invoice detail with lines, totals and bookkeeping status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvoiceDetail,
});

function InvoiceDetail() {
  const { invoiceId } = Route.useParams();
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const invoice = useQuery(invoiceQuery(orgId, invoiceId));
  const items = useQuery(invoiceItemsQuery(orgId, invoiceId));
  const queryClient = useQueryClient();

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["invoice"] });
    void queryClient.invalidateQueries({ queryKey: ["invoices"] });
    void queryClient.invalidateQueries({ queryKey: ["invoice-items"] });
    void queryClient.invalidateQueries({ queryKey: ["invoice-balances"] });
    void queryClient.invalidateQueries({ queryKey: ["client-receivables"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard-charts"] });
  }

  const post = useMutation({
    mutationFn: () => postInvoice(orgId!, invoiceId),
    onSuccess: () => {
      toast.success("Invoice posted to your books");
      refresh();
    },
    onError: (error: Error) =>
      toast.error("Could not post the invoice", { description: error.message }),
  });

  const cancel = useMutation({
    mutationFn: () => voidInvoice(orgId!, invoiceId, "Voided from the invoice page"),
    onSuccess: () => {
      toast.success("Invoice voided", {
        description: "A reversing entry was written; the sales are free to invoice again.",
      });
      refresh();
    },
    onError: (error: Error) =>
      toast.error("Could not void the invoice", { description: error.message }),
  });

  if (invoice.isLoading) {
    return (
      <AppShell title="Invoice">
        <Skeleton className="h-64 w-full" />
      </AppShell>
    );
  }
  const inv = invoice.data;
  if (!inv) {
    return (
      <AppShell title="Invoice">
        <Card>
          <CardHeader>
            <CardTitle>Invoice not found</CardTitle>
            <CardDescription>It may belong to another agency or have been removed.</CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title={inv.invoice_no}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{inv.invoice_no}</h2>
            <p className="text-sm text-muted-foreground">
              {inv.clients?.name} · {inv.clients?.client_code} · {inv.invoice_date}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Badge variant={invoiceStatusVariant(inv.status)}>
              {INVOICE_STATUS_LABELS[inv.status]}
            </Badge>
            <Badge variant={settlementVariant(inv.payment_status)}>
              {SETTLEMENT_LABELS[inv.payment_status]}
            </Badge>
            {inv.status === "draft" && can(membership, "accounting.post") && (
              <Button onClick={() => post.mutate()} disabled={post.isPending}>
                {post.isPending ? "Posting…" : "Post to books"}
              </Button>
            )}
            {(inv.status === "draft" || inv.status === "posted") &&
              can(membership, "invoice.cancel") && (
                <Button
                  variant="outline"
                  onClick={() => cancel.mutate()}
                  disabled={cancel.isPending}
                >
                  {cancel.isPending ? "Voiding…" : "Void"}
                </Button>
              )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Subtotal</CardDescription>
              <CardTitle className="text-xl">{money(inv.subtotal, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Discount</CardDescription>
              <CardTitle className="text-xl">{money(inv.discount, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tax</CardDescription>
              <CardTitle className="text-xl">{money(inv.tax, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Grand total</CardDescription>
              <CardTitle className="text-xl">{money(inv.grand_total, currency)}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>What is being billed</CardTitle>
            <CardDescription>
              Each line points back to the ticket, visa or package it came from.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {items.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(items.data ?? []).map((i) => (
                    <TableRow key={i.id}>
                      <TableCell>{INVOICE_ITEM_LABELS[i.item_type]}</TableCell>
                      <TableCell>{i.description}</TableCell>
                      <TableCell className="text-right">{i.qty}</TableCell>
                      <TableCell className="text-right">{money(i.unit_price, currency)}</TableCell>
                      <TableCell className="text-right">{money(i.total, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {inv.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
              <CardDescription>{inv.notes}</CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
