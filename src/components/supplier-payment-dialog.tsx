import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { money } from "@/lib/clients";
import {
  METHOD_LABELS,
  billBalancesQuery,
  createSupplierPayment,
  financialAccountsQuery,
  type PaymentMethod,
} from "@/lib/suppliers";

export function SupplierPaymentDialog({
  orgId,
  supplierId,
  supplierName,
  currency,
  open,
  onClose,
}: {
  orgId: string;
  supplierId: string;
  supplierName: string;
  currency: string;
  open: boolean;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [paidAt, setPaidAt] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [alloc, setAlloc] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const accounts = useQuery({ ...financialAccountsQuery(orgId), enabled: open });
  const balances = useQuery({ ...billBalancesQuery(orgId, supplierId), enabled: open });
  const outstanding = useMemo(
    () => (balances.data ?? []).filter((b) => b.status === "posted" && Number(b.balance) > 0),
    [balances.data],
  );

  const allocations = outstanding
    .map((b) => ({ bill_id: b.bill_id, amount: Number(alloc[b.bill_id] ?? 0) }))
    .filter((a) => a.amount > 0);
  const allocated = allocations.reduce((s, a) => s + a.amount, 0);
  const paying = Number(amount || 0);
  const unallocated = paying - allocated;

  const mutation = useMutation({
    mutationFn: () =>
      createSupplierPayment({
        orgId,
        supplierId,
        amount: paying,
        financialAccountId: accountId,
        allocations,
        method,
        ...(paidAt ? { paidAt } : {}),
        ...(reference ? { reference } : {}),
        ...(notes ? { notes } : {}),
      }),
    onSuccess: () => {
      toast.success("Payment recorded");
      setAmount("");
      setAlloc({});
      setReference("");
      setNotes("");
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["supplier-payments"] });
      void queryClient.invalidateQueries({ queryKey: ["bill-balances"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier-payables"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record the payment", { description: error.message }),
  });

  const invalid = !accountId || paying <= 0 || allocated > paying;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pay {supplierName}</DialogTitle>
          <DialogDescription>
            Settle one or more posted bills. Anything you pay beyond the bills is kept as an advance
            with the supplier.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="p-amount">
              Amount <span className="text-destructive">*</span>
            </Label>
            <Input
              id="p-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-account">
              Paid from <span className="text-destructive">*</span>
            </Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger id="p-account">
                <SelectValue placeholder="Cash, bank or mobile account" />
              </SelectTrigger>
              <SelectContent>
                {(accounts.data ?? []).map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-method">Method</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
              <SelectTrigger id="p-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(METHOD_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-date">Payment date</Label>
            <Input
              id="p-date"
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="p-ref">Reference</Label>
            <Input id="p-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>

          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium">Outstanding bills</p>
            {outstanding.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No posted bills are waiting for payment — this will be recorded as an advance.
              </p>
            ) : (
              <div className="space-y-2">
                {outstanding.map((b) => (
                  <div key={b.bill_id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs">{b.bill_no}</p>
                      <p className="text-xs text-muted-foreground">
                        Outstanding {money(b.balance, currency)}
                        {b.due_date ? ` · due ${b.due_date}` : ""}
                      </p>
                    </div>
                    <Input
                      aria-label={`Amount to allocate to bill ${b.bill_no}`}
                      className="w-32"
                      type="number"
                      min="0"
                      max={b.balance}
                      step="0.01"
                      value={alloc[b.bill_id] ?? ""}
                      onChange={(e) => setAlloc((a) => ({ ...a, [b.bill_id]: e.target.value }))}
                    />
                  </div>
                ))}
                <div className="flex justify-between pt-1 text-sm">
                  <span className="text-muted-foreground">Allocated</span>
                  <span className="font-mono text-xs">{money(allocated, currency)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {unallocated < 0 ? "Over-allocated" : "Kept as advance"}
                  </span>
                  <span className="font-mono text-xs">{money(unallocated, currency)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="p-notes">Notes</Label>
            <Textarea
              id="p-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={invalid || mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
