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
import {
  BOOKING_ACTION_LABELS,
  bookingLifecycleAction,
  type BookingAction,
} from "@/lib/bookings";

type Props = {
  orgId: string;
  bookingId: string;
  bookingNo: string;
  action: BookingAction | null;
  onClose: () => void;
};

const empty = { txnDate: "", holdDeadline: "", notes: "" };

const DESCRIPTIONS: Record<BookingAction, string> = {
  hold: "Block the seat with the airline and record when the hold runs out.",
  confirm: "The client has agreed — the booking is ready to be ticketed.",
  expire: "The hold ran out without a ticket being issued.",
  cancel: "Drop the booking. It stays on record with its full history.",
};

export function BookingLifecycleDialog({
  orgId,
  bookingId,
  bookingNo,
  action,
  onClose,
}: Props) {
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!action) throw new Error("No step selected.");
      return bookingLifecycleAction({
        orgId,
        bookingId,
        action,
        ...(form.txnDate ? { txnDate: form.txnDate } : {}),
        ...(action === "hold" && form.holdDeadline
          ? { holdDeadline: new Date(form.holdDeadline).toISOString() }
          : {}),
        ...(form.notes ? { notes: form.notes } : {}),
      });
    },
    onSuccess: () => {
      toast.success(`${action ? BOOKING_ACTION_LABELS[action] : "Step"} recorded`, {
        description: `Booking ${bookingNo} history updated.`,
      });
      setForm(empty);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["booking"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-history"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record that step", { description: error.message }),
  });

  return (
    <Dialog open={!!action} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {action ? BOOKING_ACTION_LABELS[action] : ""} · {bookingNo}
          </DialogTitle>
          <DialogDescription>{action ? DESCRIPTIONS[action] : ""}</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="bl-date">Date</Label>
            <Input
              id="bl-date"
              type="date"
              value={form.txnDate}
              onChange={(e) => setForm((f) => ({ ...f, txnDate: e.target.value }))}
            />
          </div>

          {action === "hold" && (
            <div className="grid gap-2">
              <Label htmlFor="bl-hold">Hold expires</Label>
              <Input
                id="bl-hold"
                type="datetime-local"
                value={form.holdDeadline}
                onChange={(e) => setForm((f) => ({ ...f, holdDeadline: e.target.value }))}
              />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="bl-notes">Notes</Label>
            <Textarea
              id="bl-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <DialogFooter>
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
