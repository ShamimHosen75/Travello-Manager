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
import { VISA_ACTION_LABELS, visaLifecycleAction, type VisaAction } from "@/lib/visa";

type Props = {
  orgId: string;
  applicationId: string;
  applicationNo: string;
  action: VisaAction | null;
  onClose: () => void;
};

const empty = {
  txnDate: "",
  penalty: "",
  supplierFee: "",
  agencyServiceCharge: "",
  customerCharge: "",
  refundableAmount: "",
  visaNumber: "",
  visaIssueDate: "",
  visaExpiryDate: "",
  notes: "",
};

const DESCRIPTIONS: Record<VisaAction, string> = {
  submit: "Record the day the file went to the embassy or visa centre.",
  process: "The embassy has accepted the file and it is under assessment.",
  approve: "The visa was granted — record the visa number and its validity.",
  reject: "The visa was refused. Any non-refundable fee stays on record.",
  deliver: "The passport and visa were handed back to the client.",
  cancel: "Cancel the application before a decision. Fees already paid stay on record.",
  refund: "Confirm what you are giving back to the client after a refusal or cancellation.",
};

export function VisaLifecycleDialog({
  orgId,
  applicationId,
  applicationNo,
  action,
  onClose,
}: Props) {
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const mutation = useMutation({
    mutationFn: async () => {
      if (!action) throw new Error("No step selected.");
      return visaLifecycleAction({
        orgId,
        applicationId,
        action,
        penalty: num(form.penalty),
        supplierFee: num(form.supplierFee),
        agencyServiceCharge: num(form.agencyServiceCharge),
        customerCharge: num(form.customerCharge),
        refundableAmount: num(form.refundableAmount),
        ...(form.txnDate ? { txnDate: form.txnDate } : {}),
        ...(form.visaNumber ? { visaNumber: form.visaNumber } : {}),
        ...(form.visaIssueDate ? { visaIssueDate: form.visaIssueDate } : {}),
        ...(form.visaExpiryDate ? { visaExpiryDate: form.visaExpiryDate } : {}),
        ...(form.notes ? { notes: form.notes } : {}),
      });
    },
    onSuccess: () => {
      toast.success(`${action ? VISA_ACTION_LABELS[action] : "Step"} recorded`, {
        description: `Application ${applicationNo} history updated.`,
      });
      setForm(empty);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["visa"] });
      void queryClient.invalidateQueries({ queryKey: ["visas"] });
      void queryClient.invalidateQueries({ queryKey: ["visa-history"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record that step", { description: error.message }),
  });

  const showVisaDetails = action === "approve";
  const showCharges = action === "approve" || action === "reject" || action === "cancel";
  const showRefund = action === "refund";

  return (
    <Dialog open={!!action} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {action ? VISA_ACTION_LABELS[action] : ""} · {applicationNo}
          </DialogTitle>
          <DialogDescription>{action ? DESCRIPTIONS[action] : ""}</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="v-date">Date</Label>
            <Input
              id="v-date"
              type="date"
              value={form.txnDate}
              onChange={(e) => set("txnDate")(e.target.value)}
            />
          </div>

          {showVisaDetails && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="v-number">Visa number</Label>
                <Input
                  id="v-number"
                  value={form.visaNumber}
                  onChange={(e) => set("visaNumber")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-issue">Visa issued on</Label>
                <Input
                  id="v-issue"
                  type="date"
                  value={form.visaIssueDate}
                  onChange={(e) => set("visaIssueDate")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-expiry">Valid until</Label>
                <Input
                  id="v-expiry"
                  type="date"
                  value={form.visaExpiryDate}
                  onChange={(e) => set("visaExpiryDate")(e.target.value)}
                />
              </div>
            </>
          )}

          {showCharges && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="v-penalty">Embassy / penalty charge</Label>
                <Input
                  id="v-penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.penalty}
                  onChange={(e) => set("penalty")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-supplier">Extra supplier fee</Label>
                <Input
                  id="v-supplier"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.supplierFee}
                  onChange={(e) => set("supplierFee")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-agency">Your service charge</Label>
                <Input
                  id="v-agency"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.agencyServiceCharge}
                  onChange={(e) => set("agencyServiceCharge")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-customer">Charged to client</Label>
                <Input
                  id="v-customer"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.customerCharge}
                  onChange={(e) => set("customerCharge")(e.target.value)}
                />
              </div>
            </>
          )}

          {showRefund && (
            <div className="grid gap-2">
              <Label htmlFor="v-refund">Refundable to client</Label>
              <Input
                id="v-refund"
                type="number"
                min="0"
                step="0.01"
                value={form.refundableAmount}
                onChange={(e) => set("refundableAmount")(e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="v-notes">Notes</Label>
            <Textarea
              id="v-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes")(e.target.value)}
            />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
