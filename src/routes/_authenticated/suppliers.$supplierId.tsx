import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SupplierBillDialog } from "@/components/supplier-bill-dialog";
import { SupplierPaymentDialog } from "@/components/supplier-payment-dialog";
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
import { can, membershipQuery } from "@/lib/org";
import {
  BILL_STATUS_LABELS,
  METHOD_LABELS,
  SETTLEMENT_LABELS,
  SUPPLIER_TYPE_LABELS,
  billBalancesQuery,
  payablesQuery,
  postSupplierBill,
  supplierBillsQuery,
  supplierPaymentsQuery,
  supplierQuery,
  voidSupplierBill,
} from "@/lib/suppliers";

export const Route = createFileRoute("/_authenticated/suppliers/$supplierId")({
  head: () => ({
    meta: [
      { title: "Supplier — Travello-Manager" },
      {
        name: "description",
        content:
          "Supplier profile with bills, payments, allocations and outstanding payable balance.",
      },
      { property: "og:title", content: "Supplier — Travello-Manager" },
      {
        property: "og:description",
        content: "Bill ticket costs to a supplier, post them to the books and record payments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupplierDetailPage,
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}

function SupplierDetailPage() {
  const { supplierId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canManage = can(membership, "supplier.manage");
  const canPost = can(membership, "accounting.post");
  const canPay = can(membership, "supplier_payment.create");
  const [billOpen, setBillOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const queryClient = useQueryClient();

  const supplier = useQuery(supplierQuery(orgId, supplierId));
  const bills = useQuery(supplierBillsQuery(orgId, supplierId));
  const balances = useQuery(billBalancesQuery(orgId, supplierId));
  const payments = useQuery(supplierPaymentsQuery(orgId, supplierId));
  const payables = useQuery(payablesQuery(orgId));

  const balanceFor = (billId: string) =>
    Number((balances.data ?? []).find((b) => b.bill_id === billId)?.balance ?? 0);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
    void queryClient.invalidateQueries({ queryKey: ["bill-balances"] });
    void queryClient.invalidateQueries({ queryKey: ["supplier-payables"] });
    void queryClient.invalidateQueries({ queryKey: ["unbilled-tickets"] });
  }

  const post = useMutation({
    mutationFn: (billId: string) => postSupplierBill(orgId!, billId),
    onSuccess: () => {
      toast.success("Bill posted to the books");
      invalidate();
    },
    onError: (error: Error) =>
      toast.error("Could not post the bill", { description: error.message }),
  });

  const voidBill = useMutation({
    mutationFn: (billId: string) => voidSupplierBill(orgId!, billId),
    onSuccess: () => {
      toast.success("Bill voided", { description: "A reversing entry keeps the history intact." });
      invalidate();
    },
    onError: (error: Error) =>
      toast.error("Could not void the bill", { description: error.message }),
  });

  const s = supplier.data;

  return (
    <AppShell title={s ? s.name : "Supplier"}>
      {loadingMembership || supplier.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : !s ? (
        <Card>
          <CardHeader>
            <CardTitle>Supplier not found</CardTitle>
            <CardDescription>
              This supplier does not exist, or it belongs to another agency.{" "}
              <Link to="/suppliers" className="underline">
                Back to suppliers
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>{s.name}</CardTitle>
                <CardDescription className="font-mono text-xs">{s.supplier_code}</CardDescription>
              </div>
              <Badge variant={s.status === "active" ? "secondary" : "outline"}>{s.status}</Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Field label="Type" value={SUPPLIER_TYPE_LABELS[s.type]} />
              <Field label="Contact" value={s.contact_person ?? "—"} />
              <Field label="Phone" value={s.phone ?? "—"} />
              <Field label="Email" value={s.email ?? "—"} />
              <Field label="Country" value={s.country ?? "—"} />
              <Field label="Credit limit" value={money(s.credit_limit, currency)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payable</CardTitle>
              <CardDescription>
                Outstanding on posted bills, worked out from your books.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="font-mono text-2xl">{money(payables.data?.[s.id] ?? 0, currency)}</p>
              <div className="flex flex-wrap gap-2">
                {canManage && (
                  <Button size="sm" variant="outline" onClick={() => setBillOpen(true)}>
                    <FileText className="mr-1 h-4 w-4" /> Bill tickets
                  </Button>
                )}
                {canPay && (
                  <Button size="sm" onClick={() => setPayOpen(true)}>
                    <Wallet className="mr-1 h-4 w-4" /> Record payment
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Bills</CardTitle>
              <CardDescription>
                Draft bills can be posted or voided. Posted bills stay in the books forever —
                voiding adds a reversing entry instead of deleting anything.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {bills.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (bills.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No bills yet. Use “Bill tickets” to turn ticket costs into a supplier bill.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Bill</TableHead>
                        <TableHead className="hidden md:table-cell">Date</TableHead>
                        <TableHead className="hidden md:table-cell">Due</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-40 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bills.data!.map((b) => (
                        <TableRow key={b.id}>
                          <TableCell className="font-mono text-xs">{b.bill_no}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {b.bill_date}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {b.due_date ?? "—"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(b.grand_total, currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {b.status === "posted" ? money(balanceFor(b.id), currency) : "—"}
                          </TableCell>
                          <TableCell className="space-x-1">
                            <Badge variant={b.status === "posted" ? "secondary" : "outline"}>
                              {BILL_STATUS_LABELS[b.status]}
                            </Badge>
                            {b.status === "posted" && (
                              <Badge variant="outline">{SETTLEMENT_LABELS[b.payment_status]}</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {b.status === "draft" && canPost && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={post.isPending}
                                  onClick={() => post.mutate(b.id)}
                                >
                                  Post
                                </Button>
                              )}
                              {b.status !== "void" && canPost && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={voidBill.isPending}
                                  onClick={() => voidBill.mutate(b.id)}
                                >
                                  Void
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Payments</CardTitle>
              <CardDescription>
                Each payment reduces what you owe on the bills it was allocated to.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {payments.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (payments.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No payments yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Payment</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="hidden md:table-cell">Paid from</TableHead>
                        <TableHead className="hidden md:table-cell">Method</TableHead>
                        <TableHead className="hidden lg:table-cell">Reference</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.data!.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs">{p.payment_no}</TableCell>
                          <TableCell className="text-sm">{p.paid_at}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {p.financial_accounts?.name ?? "—"}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {METHOD_LABELS[p.method]}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {p.reference ?? "—"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(p.amount, currency)}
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
            <>
              <SupplierBillDialog
                orgId={orgId}
                supplierId={s.id}
                supplierName={s.name}
                currency={currency}
                open={billOpen}
                onClose={() => setBillOpen(false)}
              />
              <SupplierPaymentDialog
                orgId={orgId}
                supplierId={s.id}
                supplierName={s.name}
                currency={currency}
                open={payOpen}
                onClose={() => setPayOpen(false)}
              />
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
