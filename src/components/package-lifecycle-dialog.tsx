import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Textarea } from "@/components/ui/textarea";
import { PACKAGE_ACTION_LABELS, packageLifecycleAction } from "@/lib/packages";
import type { PackageAction } from "@/lib/packages";

export function PackageLifecycleDialog({
  orgId,
  packageId,
  action,
  open,
  onClose,
}: {
  orgId: string;
  packageId: string;
  action: PackageAction;
  open: boolean;
  onClose: () => void;
}) {
  const [txnDate, setTxnDate] = useState("");
  const [penalty, setPenalty] = useState("");
  const [supplierFee, setSupplierFee] = useState("");
  const [serviceCharge, setServiceCharge] = useState("");
  const [customerCharge, setCustomerCharge] = useState("");
  const [refundable, setRefundable] = useState("");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const showCharges = action === "cancel" || action === "complete" || action === "refund";

  const mutation = useMutation({
    mutationFn: () =>
      packageLifecycleAction({
        orgId,
        packageId,
        action,
        penalty: num(penalty),
        supplierFee: num(supplierFee),
        agencyServiceCharge: num(serviceCharge),
        customerCharge: num(customerCharge),
        refundableAmount: num(refundable),
        ...(txnDate ? { txnDate } : {}),
        ...(notes ? { notes } : {}),
      }),
    onSuccess: () => {
      toast.success(`${PACKAGE_ACTION_LABELS[action]} recorded`);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["package"] });
      void queryClient.invalidateQueries({ queryKey: ["package-history"] });
      void queryClient.invalidateQueries({ queryKey: ["packages"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-charts"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record this step", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{PACKAGE_ACTION_LABELS[action]}</DialogTitle>
          <DialogDescription>
            This is added to the booking history. Nothing already recorded is changed or removed.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="pl-date">Date</Label>
            <Input
              id="pl-date"
              type="date"
              value={txnDate}
              onChange={(e) => setTxnDate(e.target.value)}
            />
          </div>

          {showCharges && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="pl-penalty">Supplier penalty</Label>
                <Input
                  id="pl-penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  value={penalty}
                  onChange={(e) => setPenalty(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pl-sfee">Extra supplier fee</Label>
                <Input
                  id="pl-sfee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={supplierFee}
                  onChange={(e) => setSupplierFee(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pl-service">Your service charge</Label>
                <Input
                  id="pl-service"
                  type="number"
                  min="0"
                  step="0.01"
                  value={serviceCharge}
                  onChange={(e) => setServiceCharge(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pl-customer">Charged to client</Label>
                <Input
                  id="pl-customer"
                  type="number"
                  min="0"
                  step="0.01"
                  value={customerCharge}
                  onChange={(e) => setCustomerCharge(e.target.value)}
                />
              </div>
            </>
          )}

          {action === "refund" && (
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="pl-refund">Refundable to client</Label>
              <Input
                id="pl-refund"
                type="number"
                min="0"
                step="0.01"
                value={refundable}
                onChange={(e) => setRefundable(e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="pl-notes">Notes</Label>
            <Textarea
              id="pl-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : PACKAGE_ACTION_LABELS[action]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
