import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { createBillFromTickets, unbilledTicketsQuery } from "@/lib/suppliers";

export function SupplierBillDialog({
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
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [billDate, setBillDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reference, setReference] = useState("");
  const queryClient = useQueryClient();

  const tickets = useQuery({ ...unbilledTicketsQuery(orgId), enabled: open });
  const chosen = useMemo(
    () => (tickets.data ?? []).filter((t) => selected[t.id]),
    [tickets.data, selected],
  );
  const total = chosen.reduce((sum, t) => sum + Number(t.supplier_cost), 0);

  const mutation = useMutation({
    mutationFn: () =>
      createBillFromTickets({
        orgId,
        supplierId,
        ticketIds: chosen.map((t) => t.id),
        ...(billDate ? { billDate } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(reference ? { reference } : {}),
      }),
    onSuccess: () => {
      toast.success("Bill created as a draft", {
        description: "Post it to record the cost in your books.",
      });
      setSelected({});
      setReference("");
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
      void queryClient.invalidateQueries({ queryKey: ["bill-balances"] });
      void queryClient.invalidateQueries({ queryKey: ["unbilled-tickets"] });
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (error: Error) =>
      toast.error("Could not create the bill", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bill tickets to {supplierName}</DialogTitle>
          <DialogDescription>
            Pick the tickets you bought from this supplier. Each ticket&apos;s cost becomes a line
            on the bill, and a ticket can only be billed once.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="b-date">Bill date</Label>
            <Input
              id="b-date"
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="b-due">Due date</Label>
            <Input
              id="b-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="b-ref">Supplier reference</Label>
            <Input id="b-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
        </div>

        {tickets.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : (tickets.data ?? []).length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Every ticket is already billed. Record a ticket first, then bill it here.
          </p>
        ) : (
          <div className="max-h-72 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead>Ticket</TableHead>
                  <TableHead className="hidden sm:table-cell">Route</TableHead>
                  <TableHead className="hidden sm:table-cell">Issued</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.data!.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <Checkbox
                        aria-label={`Select ticket ${t.ticket_no}`}
                        checked={!!selected[t.id]}
                        onCheckedChange={(v) => setSelected((s) => ({ ...s, [t.id]: !!v }))}
                      />
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="font-mono text-xs">{t.ticket_no}</span>
                      {t.airline_name && (
                        <span className="block text-xs text-muted-foreground">
                          {t.airline_name}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">
                      {t.origin && t.destination ? `${t.origin} → ${t.destination}` : "—"}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">{t.issue_date}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {money(t.supplier_cost, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <DialogFooter className="items-center gap-3 sm:justify-between">
          <p className="text-sm">
            {chosen.length} selected ·{" "}
            <span className="font-mono text-xs">{money(total, currency)}</span>
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={chosen.length === 0 || mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? "Creating…" : "Create bill"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
