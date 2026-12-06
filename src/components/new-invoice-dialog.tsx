import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { clientsQuery, money } from "@/lib/clients";
import { INVOICE_ITEM_LABELS, createInvoiceFromSales, uninvoicedSalesQuery } from "@/lib/invoices";

export function NewInvoiceDialog({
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
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reference, setReference] = useState("");
  const queryClient = useQueryClient();

  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open && !clientId });
  const sales = useQuery({ ...uninvoicedSalesQuery(orgId, client), enabled: open && !!client });

  const chosen = useMemo(
    () => (sales.data ?? []).filter((s) => selected[s.id]),
    [sales.data, selected],
  );
  const total = chosen.reduce((sum, s) => sum + s.amount, 0);

  const mutation = useMutation({
    mutationFn: () => {
      if (!client) throw new Error("Choose the client this invoice is for.");
      if (chosen.length === 0) throw new Error("Tick at least one sale to bill.");
      return createInvoiceFromSales({
        orgId,
        clientId: client,
        ticketIds: chosen.filter((s) => s.kind === "ticket").map((s) => s.id),
        visaIds: chosen.filter((s) => s.kind === "visa").map((s) => s.id),
        packageIds: chosen.filter((s) => s.kind === "package").map((s) => s.id),
        ...(invoiceDate ? { invoiceDate } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(reference ? { reference } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Invoice created as a draft", {
        description: "Post it to record the sale in your books.",
      });
      setSelected({});
      setReference("");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["uninvoiced-sales"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not create the invoice", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>
            Pick the tickets, visas and packages to bill. Each sale can only appear on one invoice.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {!clientId && (
            <div className="grid gap-2">
              <Label htmlFor="inv-client">Client</Label>
              <Select
                value={client}
                onValueChange={(v) => {
                  setClient(v);
                  setSelected({});
                }}
              >
                <SelectTrigger id="inv-client">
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

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="inv-date">Invoice date</Label>
              <Input
                id="inv-date"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="inv-due">Payment due</Label>
              <Input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="inv-ref">Reference</Label>
              <Input
                id="inv-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>

          {!client ? (
            <p className="text-sm text-muted-foreground">
              Choose a client to see what can still be invoiced.
            </p>
          ) : sales.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (sales.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Everything sold to this client has already been invoiced.
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Type</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(sales.data ?? []).map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Checkbox
                          checked={!!selected[s.id]}
                          onCheckedChange={(v) =>
                            setSelected((prev) => ({ ...prev, [s.id]: v === true }))
                          }
                          aria-label={`Bill ${s.reference}`}
                        />
                      </TableCell>
                      <TableCell>{INVOICE_ITEM_LABELS[s.kind]}</TableCell>
                      <TableCell className="font-medium">{s.reference}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {s.description || "—"}
                      </TableCell>
                      <TableCell>{s.date}</TableCell>
                      <TableCell className="text-right">{money(s.amount, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <p className="rounded-md bg-muted p-3 text-sm">
            {chosen.length} item{chosen.length === 1 ? "" : "s"} selected · total{" "}
            <strong>{money(total, currency)}</strong>
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || chosen.length === 0}
          >
            {mutation.isPending ? "Creating…" : "Create draft invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
