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
import { ACTION_LABELS, ticketLifecycleAction, type TicketAction } from "@/lib/tickets";

type Props = {
  orgId: string;
  ticketId: string;
  ticketNo: string;
  action: TicketAction | null;
  onClose: () => void;
};

const empty = {
  txnDate: "",
  fareDifference: "",
  airlinePenalty: "",
  supplierFee: "",
  agencyServiceCharge: "",
  customerCharge: "",
  refundableAmount: "",
  notes: "",
};

const DESCRIPTIONS: Record<TicketAction, string> = {
  reissue: "Record a date or route change. The original ticket keeps its full history.",
  void: "Void the ticket on the same day it was issued, before the airline settles it.",
  cancel: "Cancel the ticket. Penalties and any charge to the client are kept on record.",
  refund_request: "Log the refund claim and the amount you expect back from the airline.",
  refund: "Confirm the refund has been received and settled.",
};

export function TicketLifecycleDialog({ orgId, ticketId, ticketNo, action, onClose }: Props) {
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));

  const mutation = useMutation({
    mutationFn: async () => {
      if (!action) throw new Error("No action selected.");
      return ticketLifecycleAction({
        orgId,
        ticketId,
        action,
        fareDifference: num(form.fareDifference),
        airlinePenalty: num(form.airlinePenalty),
        supplierFee: num(form.supplierFee),
        agencyServiceCharge: num(form.agencyServiceCharge),
        customerCharge: num(form.customerCharge),
        refundableAmount: num(form.refundableAmount),
        ...(form.txnDate ? { txnDate: form.txnDate } : {}),
        ...(form.notes ? { notes: form.notes } : {}),
      });
    },
    onSuccess: () => {
      toast.success(`${action ? ACTION_LABELS[action] : "Action"} recorded`, {
        description: `Ticket ${ticketNo} history updated.`,
      });
      setForm(empty);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["ticket"] });
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
      void queryClient.invalidateQueries({ queryKey: ["ticket-history"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record that change", { description: error.message }),
  });

  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const showReissue = action === "reissue";
  const showPenalty = action === "reissue" || action === "void" || action === "cancel";
  const showRefund = action === "refund_request" || action === "refund";

  return (
    <Dialog open={!!action} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {action ? ACTION_LABELS[action] : ""} · {ticketNo}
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
            <Label htmlFor="l-date">Date</Label>
            <Input
              id="l-date"
              type="date"
              value={form.txnDate}
              onChange={(e) => set("txnDate")(e.target.value)}
            />
          </div>

          {showReissue && (
            <div className="grid gap-2">
              <Label htmlFor="l-fare">Fare difference</Label>
              <Input
                id="l-fare"
                type="number"
                min="0"
                step="0.01"
                value={form.fareDifference}
                onChange={(e) => set("fareDifference")(e.target.value)}
              />
            </div>
          )}

          {showPenalty && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="l-penalty">Airline penalty</Label>
                <Input
                  id="l-penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.airlinePenalty}
                  onChange={(e) => set("airlinePenalty")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="l-supplier">Supplier fee</Label>
                <Input
                  id="l-supplier"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.supplierFee}
                  onChange={(e) => set("supplierFee")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="l-agency">Your service charge</Label>
                <Input
                  id="l-agency"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.agencyServiceCharge}
                  onChange={(e) => set("agencyServiceCharge")(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="l-customer">Charged to client</Label>
                <Input
                  id="l-customer"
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
              <Label htmlFor="l-refund">Refundable amount</Label>
              <Input
                id="l-refund"
                type="number"
                min="0"
                step="0.01"
                value={form.refundableAmount}
                onChange={(e) => set("refundableAmount")(e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="l-notes">Notes</Label>
            <Textarea
              id="l-notes"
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
