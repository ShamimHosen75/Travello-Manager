import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plane } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { createTicketQuick, money, passengersQuery, type TicketRow } from "@/lib/clients";

type Props = {
  orgId: string;
  clientId: string;
  clientName: string;
  currency: string;
  size?: "sm" | "default";
  variant?: "default" | "outline" | "secondary";
};

const empty = {
  passengerId: "",
  pnr: "",
  airlineName: "",
  origin: "",
  destination: "",
  tripType: "oneway" as TicketRow["trip_type"],
  departureDate: "",
  supplierCost: "",
  serviceCharge: "",
  discount: "",
  sellingPrice: "",
  remarks: "",
};

export function QuickTicketDialog({
  orgId,
  clientId,
  clientName,
  currency,
  size = "sm",
  variant = "outline",
}: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();

  const passengers = useQuery({ ...passengersQuery(orgId, clientId), enabled: open && !!orgId });

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const previewProfit = num(form.sellingPrice) - num(form.supplierCost) - num(form.discount);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!form.sellingPrice.trim()) throw new Error("Selling price is required.");
      return createTicketQuick({
        orgId,
        clientId,
        passengerId: form.passengerId || null,
        pnr: form.pnr,
        airlineName: form.airlineName,
        origin: form.origin,
        destination: form.destination,
        tripType: form.tripType,
        departureDate: form.departureDate,
        supplierCost: num(form.supplierCost),
        serviceCharge: num(form.serviceCharge),
        discount: num(form.discount),
        sellingPrice: num(form.sellingPrice),
        remarks: form.remarks,
      });
    },
    onSuccess: () => {
      toast.success("Ticket recorded", { description: `Saved against ${clientName}.` });
      setForm(empty);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (error: Error) =>
      toast.error("Could not save the ticket", { description: error.message }),
  });

  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size} variant={variant}>
          <Plane className="mr-1 h-4 w-4" /> New ticket
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Quick ticket for {clientName}</DialogTitle>
          <DialogDescription>
            Profit is calculated on the server from selling price, supplier cost and discount.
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
            <Label htmlFor="qt-passenger">Passenger</Label>
            <Select value={form.passengerId} onValueChange={set("passengerId")}>
              <SelectTrigger id="qt-passenger">
                <SelectValue placeholder="Not specified" />
              </SelectTrigger>
              <SelectContent>
                {(passengers.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.full_name}
                    {p.passport_no ? ` · ${p.passport_no}` : ""}
                  </SelectItem>
                ))}
                {(passengers.data ?? []).length === 0 && (
                  <div className="px-2 py-3 text-xs text-muted-foreground">
                    No passengers saved for this client yet.
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-pnr">PNR</Label>
            <Input id="qt-pnr" value={form.pnr} onChange={(e) => set("pnr")(e.target.value)} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-airline">Airline</Label>
            <Input
              id="qt-airline"
              value={form.airlineName}
              onChange={(e) => set("airlineName")(e.target.value)}
              placeholder="Biman Bangladesh"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-trip">Trip type</Label>
            <Select value={form.tripType} onValueChange={(v) => set("tripType")(v)}>
              <SelectTrigger id="qt-trip">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="oneway">One way</SelectItem>
                <SelectItem value="round">Round trip</SelectItem>
                <SelectItem value="multicity">Multi-city</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-origin">From</Label>
            <Input
              id="qt-origin"
              value={form.origin}
              onChange={(e) => set("origin")(e.target.value)}
              placeholder="DAC"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-destination">To</Label>
            <Input
              id="qt-destination"
              value={form.destination}
              onChange={(e) => set("destination")(e.target.value)}
              placeholder="DXB"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-departure">Travel date</Label>
            <Input
              id="qt-departure"
              type="date"
              value={form.departureDate}
              onChange={(e) => set("departureDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-supplier">Supplier cost</Label>
            <Input
              id="qt-supplier"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierCost}
              onChange={(e) => set("supplierCost")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-service">Service charge</Label>
            <Input
              id="qt-service"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceCharge}
              onChange={(e) => set("serviceCharge")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-discount">Discount</Label>
            <Input
              id="qt-discount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount}
              onChange={(e) => set("discount")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="qt-selling">
              Selling price <span className="text-destructive">*</span>
            </Label>
            <Input
              id="qt-selling"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="qt-remarks">Remarks</Label>
            <Textarea
              id="qt-remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => set("remarks")(e.target.value)}
            />
          </div>

          <p className="rounded-md bg-muted px-3 py-2 text-sm sm:col-span-2">
            Expected profit: <span className="font-semibold">{money(previewProfit, currency)}</span>{" "}
            <span className="text-xs text-muted-foreground">
              (the server recalculates and stores its own figure)
            </span>
          </p>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
