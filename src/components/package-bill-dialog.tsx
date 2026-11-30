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
import { createSupplierBillFromPackages, unbilledPackagesQuery } from "@/lib/packages";

export function PackageBillDialog({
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
  const allPackages = useQuery({ ...unbilledPackagesQuery(orgId), enabled: open });
  // Show packages booked with the chosen supplier, plus ones with no supplier recorded.
  const packages = {
    ...allPackages,
    data: (allPackages.data ?? []).filter(
      (p) => !supplier || !p.supplier_id || p.supplier_id === supplier,
    ),
  };

  const chosen = useMemo(
    () => packages.data.filter((v) => selected[v.id]),
    [packages.data, selected],
  );
  const total = chosen.reduce((sum, v) => sum + Number(v.supplier_cost), 0);

  const mutation = useMutation({
    mutationFn: () => {
      if (!supplier) throw new Error("Choose the tour operator or supplier to bill.");
      if (chosen.length === 0) throw new Error("Tick at least one package.");
      return createSupplierBillFromPackages({
        orgId,
        supplierId: supplier,
        packageIds: chosen.map((v) => v.id),
        ...(billDate ? { billDate } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(reference ? { reference } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Package bill created as a draft", {
        description: "Post it to record what you owe the supplier.",
      });
      setSelected({});
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
      void queryClient.invalidateQueries({ queryKey: ["unbilled-packages"] });
      void queryClient.invalidateQueries({ queryKey: ["packages"] });
    },
    onError: (error: Error) =>
      toast.error("Could not create the bill", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bill package costs to a supplier</DialogTitle>
          <DialogDescription>
            Each package is billed once, at the hotel, transport, other costs and supplier fee
            already recorded.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {!supplierId && (
            <div className="grid gap-2">
              <Label htmlFor="pb-supplier">Supplier</Label>
              <Select value={supplier} onValueChange={setSupplier}>
                <SelectTrigger id="pb-supplier">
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
              <Label htmlFor="pb-date">Bill date</Label>
              <Input
                id="pb-date"
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pb-due">Payment due</Label>
              <Input
                id="pb-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pb-ref">Supplier reference</Label>
              <Input id="pb-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>

          {allPackages.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : packages.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No unbilled packages with a cost for this supplier.
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Booking</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead>Booked</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {packages.data.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <Checkbox
                          checked={!!selected[v.id]}
                          onCheckedChange={(c) =>
                            setSelected((prev) => ({ ...prev, [v.id]: c === true }))
                          }
                          aria-label={`Bill ${v.booking_no}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{v.booking_no}</TableCell>
                      <TableCell>{v.title}</TableCell>
                      <TableCell>{v.booking_date}</TableCell>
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
            {chosen.length} package{chosen.length === 1 ? "" : "s"} · total{" "}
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
