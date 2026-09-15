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
import { suppliersQuery } from "@/lib/suppliers";
import { createSupplierBillFromVisas, unbilledVisasQuery } from "@/lib/visa";

export function VisaBillDialog({
  orgId,
  currency,
  open,
  onClose,
  supplierId,
}: {
  orgId: string;
  currency: string;
  open: boolean;
  onClose: () => void;
  supplierId?: string;
}) {
  const [supplier, setSupplier] = useState(supplierId ?? "");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [billDate, setBillDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reference, setReference] = useState("");
  const queryClient = useQueryClient();

  const suppliers = useQuery({ ...suppliersQuery(orgId, ""), enabled: open && !supplierId });
  const visas = useQuery({ ...unbilledVisasQuery(orgId), enabled: open });

  const chosen = useMemo(
    () => (visas.data ?? []).filter((v) => selected[v.id]),
    [visas.data, selected],
  );
  const total = chosen.reduce((sum, v) => sum + Number(v.supplier_cost), 0);

  const mutation = useMutation({
    mutationFn: () => {
      if (!supplier) throw new Error("Choose the supplier you bought these visas from.");
      if (chosen.length === 0) throw new Error("Tick at least one application.");
      return createSupplierBillFromVisas({
        orgId,
        supplierId: supplier,
        visaIds: chosen.map((v) => v.id),
        ...(billDate ? { billDate } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(reference ? { reference } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Visa bill created as a draft", {
        description: "Post it to record what you owe the supplier.",
      });
      setSelected({});
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
      void queryClient.invalidateQueries({ queryKey: ["unbilled-visas"] });
      void queryClient.invalidateQueries({ queryKey: ["visa-ledger"] });
      void queryClient.invalidateQueries({ queryKey: ["visas"] });
    },
    onError: (error: Error) =>
      toast.error("Could not create the bill", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bill visa costs to a supplier</DialogTitle>
          <DialogDescription>
            Each application is billed once, at the embassy fee plus supplier fee already recorded.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {!supplierId && (
            <div className="grid gap-2">
              <Label htmlFor="vb-supplier">Supplier</Label>
              <Select value={supplier} onValueChange={setSupplier}>
                <SelectTrigger id="vb-supplier">
                  <SelectValue placeholder="Choose a supplier" />
                </SelectTrigger>
                <SelectContent>
                  {(suppliers.data ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} · {s.supplier_code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="vb-date">Bill date</Label>
              <Input
                id="vb-date"
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="vb-due">Payment due</Label>
              <Input
                id="vb-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="vb-ref">Supplier reference</Label>
              <Input
                id="vb-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
          </div>

          {visas.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (visas.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Every visa application with a cost has already been billed.
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Application</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Applied</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(visas.data ?? []).map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <Checkbox
                          checked={!!selected[v.id]}
                          onCheckedChange={(c) =>
                            setSelected((prev) => ({ ...prev, [v.id]: c === true }))
                          }
                          aria-label={`Bill ${v.application_no}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{v.application_no}</TableCell>
                      <TableCell>{v.country}</TableCell>
                      <TableCell>{v.applied_date}</TableCell>
                      <TableCell className="text-right">
                        {money(v.supplier_cost, currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <p className="rounded-md bg-muted p-3 text-sm">
            {chosen.length} application{chosen.length === 1 ? "" : "s"} · total{" "}
            <strong>{money(total, currency)}</strong>
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || chosen.length === 0}
          >
            {mutation.isPending ? "Creating…" : "Create draft bill"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
