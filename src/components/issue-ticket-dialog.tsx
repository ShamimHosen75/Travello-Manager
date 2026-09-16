import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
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
import { issueTicketFromBooking, type BookingRow } from "@/lib/bookings";
import { money } from "@/lib/clients";

type Props = {
  orgId: string;
  booking: BookingRow;
  currency: string;
  open: boolean;
  onClose: () => void;
};

export function IssueTicketDialog({ orgId, booking, currency, open, onClose }: Props) {
  const [form, setForm] = useState({
    supplierBaseFare: String(booking.estimated_cost || ""),
    supplierTax: "",
    supplierFee: "",
    serviceCharge: "",
    discount: "",
    directExpense: "",
    sellingPrice: String(booking.quoted_fare || ""),
    issueDate: "",
    remarks: "",
  });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const cost = num(form.supplierBaseFare) + num(form.supplierTax) + num(form.supplierFee);
  const profit = num(form.sellingPrice) - cost - num(form.discount) - num(form.directExpense);

  const mutation = useMutation({
    mutationFn: async () =>
      issueTicketFromBooking({
        orgId,
        bookingId: booking.id,
        supplierBaseFare: num(form.supplierBaseFare),
        supplierTax: num(form.supplierTax),
        supplierFee: num(form.supplierFee),
        serviceCharge: num(form.serviceCharge),
        discount: num(form.discount),
        directExpense: num(form.directExpense),
        sellingPrice: num(form.sellingPrice),
        ...(form.issueDate ? { issueDate: form.issueDate } : {}),
        ...(form.remarks ? { remarks: form.remarks } : {}),
      }),
    onSuccess: (ticketId) => {
      toast.success("Ticket issued", { description: `Booking ${booking.booking_no} is ticketed.` });
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["booking"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-history"] });
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      void navigate({ to: "/tickets/$ticketId", params: { ticketId } });
    },
    onError: (error: Error) =>
      toast.error("Could not issue the ticket", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Issue ticket · {booking.booking_no}</DialogTitle>
          <DialogDescription>
            Passenger, airline, route and dates come from the booking. Confirm the final pricing —
            cost and profit are worked out and stored by the server.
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
            <Label htmlFor="it-base">Supplier base fare</Label>
            <Input
              id="it-base"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierBaseFare}
              onChange={(e) => set("supplierBaseFare")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-tax">Tax</Label>
            <Input
              id="it-tax"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierTax}
              onChange={(e) => set("supplierTax")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-fee">Supplier fee</Label>
            <Input
              id="it-fee"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierFee}
              onChange={(e) => set("supplierFee")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-service">Your service charge</Label>
            <Input
              id="it-service"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceCharge}
              onChange={(e) => set("serviceCharge")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-discount">Discount</Label>
            <Input
              id="it-discount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount}
              onChange={(e) => set("discount")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-direct">Direct expense</Label>
            <Input
              id="it-direct"
              type="number"
              min="0"
              step="0.01"
              value={form.directExpense}
              onChange={(e) => set("directExpense")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-selling">Selling price</Label>
            <Input
              id="it-selling"
              type="number"
              min="0"
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="it-date">Issue date</Label>
            <Input
              id="it-date"
              type="date"
              value={form.issueDate}
              onChange={(e) => set("issueDate")(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="it-remarks">Remarks</Label>
            <Textarea
              id="it-remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => set("remarks")(e.target.value)}
            />
          </div>

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
            Cost {money(cost, currency)} · expected profit {money(profit, currency)}.
          </p>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Issuing…" : "Issue ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
