import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { clientsQuery, money } from "@/lib/clients";
import { createClientPayment, invoiceBalancesQuery } from "@/lib/invoices";
import { METHOD_LABELS, financialAccountsQuery } from "@/lib/suppliers";
import type { PaymentMethod } from "@/lib/suppliers";

export function ClientPaymentDialog({
  orgId,
  currency,
  clientId,
}: {
  orgId: string;
  currency: string;
  clientId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [client, setClient] = useState(clientId ?? "");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [receivedAt, setReceivedAt] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [alloc, setAlloc] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open && !clientId });
  const accounts = useQuery({ ...financialAccountsQuery(orgId), enabled: open });
  const balances = useQuery({
    ...invoiceBalancesQuery(orgId, client || undefined),
    enabled: open && !!client,
  });

  const outstanding = useMemo(
    () => (balances.data ?? []).filter((b) => b.balance > 0),
    [balances.data],
  );
  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const allocated = Object.values(alloc).reduce((sum, v) => sum + num(v), 0);
  const unallocated = num(amount) - allocated;

  function autoAllocate() {
    let left = num(amount);
    const next: Record<string, string> = {};
    for (const b of outstanding) {
      if (left <= 0) break;
      const take = Math.min(left, b.balance);
      next[b.invoice_id] = take.toFixed(2);
      left -= take;
    }
    setAlloc(next);
  }

  const mutation = useMutation({
    mutationFn: () => {
      if (!client) throw new Error("Choose the client paying you.");
      if (num(amount) <= 0) throw new Error("Enter the amount received.");
      if (!accountId) throw new Error("Choose where the money went.");
      if (allocated > num(amount))
        throw new Error("The amounts applied exceed the money received.");
      return createClientPayment({
        orgId,
        clientId: client,
        amount: num(amount),
        financialAccountId: accountId,
        allocations: Object.entries(alloc)
          .filter(([, v]) => num(v) > 0)
          .map(([invoice_id, v]) => ({ invoice_id, amount: num(v) })),
        method,
        ...(receivedAt ? { receivedAt } : {}),
        ...(reference ? { reference } : {}),
        ...(notes ? { notes } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Receipt recorded");
      setAmount("");
      setAlloc({});
      setReference("");
      setNotes("");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["client-payments"] });
      void queryClient.invalidateQueries({ queryKey: ["invoice-balances"] });
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["client-receivables"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record the receipt", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Wallet className="mr-2 h-4 w-4" /> Record receipt
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Money received from a client</DialogTitle>
          <DialogDescription>
            Apply the money to outstanding invoices. Anything left over is kept as an advance for
            this client.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          {!clientId && (
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="cp-client">Client</Label>
              <Select
                value={client}
                onValueChange={(v) => {
                  setClient(v);
                  setAlloc({});
                }}
              >
                <SelectTrigger id="cp-client">
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  {(clients.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} · {c.client_code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="cp-amount">Amount received</Label>
            <Input
              id="cp-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="cp-account">Received into</Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger id="cp-account">
                <SelectValue placeholder="Cash, bank or mobile" />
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
            <Label htmlFor="cp-method">Method</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
              <SelectTrigger id="cp-method">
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
            <Label htmlFor="cp-date">Date received</Label>
            <Input
              id="cp-date"
              type="date"
              value={receivedAt}
              onChange={(e) => setReceivedAt(e.target.value)}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="cp-ref">Reference</Label>
            <Input
              id="cp-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Cheque number, transaction id…"
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label>Apply to invoices</Label>
              <Button type="button" variant="outline" size="sm" onClick={autoAllocate}>
                Fill oldest first
              </Button>
            </div>
            {!client ? (
              <p className="text-sm text-muted-foreground">Choose a client first.</p>
            ) : balances.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : outstanding.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No unpaid invoices — the money will be kept as an advance.
              </p>
            ) : (
              <div className="space-y-2">
                {outstanding.map((b) => (
                  <div key={b.invoice_id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{b.invoice_no}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.invoice_date} · due {money(b.balance, currency)}
                      </p>
                    </div>
                    <Input
                      className="w-32"
                      type="number"
                      min="0"
                      step="0.01"
                      value={alloc[b.invoice_id] ?? ""}
                      onChange={(e) =>
                        setAlloc((prev) => ({ ...prev, [b.invoice_id]: e.target.value }))
                      }
                      aria-label={`Amount applied to ${b.invoice_no}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="cp-notes">Notes</Label>
            <Textarea
              id="cp-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
            Applied {money(allocated, currency)} · kept as advance{" "}
            {money(Math.max(unallocated, 0), currency)}
            {unallocated < 0 ? " — the amounts applied are more than the money received." : ""}
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Record receipt"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
