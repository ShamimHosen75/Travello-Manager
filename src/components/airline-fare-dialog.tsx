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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { upsertAirlineFare } from "@/lib/airlines";
import { CABIN_LABELS, TRIP_LABELS, type CabinClass, type TripType } from "@/lib/tickets";

const empty = {
  origin: "",
  destination: "",
  cabinClass: "economy" as CabinClass,
  tripType: "oneway" as TripType,
  supplierBaseFare: "",
  supplierTax: "",
  supplierFee: "",
  sellingPrice: "",
};

export function AirlineFareDialog({
  orgId,
  airlineId,
  airlineName,
  open,
  onClose,
}: {
  orgId: string;
  airlineId: string;
  airlineName: string;
  open: boolean;
  onClose: () => void;
}) {
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();
  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));

  const mutation = useMutation({
    mutationFn: () =>
      upsertAirlineFare({
        orgId,
        airlineId,
        origin: form.origin,
        destination: form.destination,
        cabinClass: form.cabinClass,
        tripType: form.tripType,
        supplierBaseFare: num(form.supplierBaseFare),
        supplierTax: num(form.supplierTax),
        supplierFee: num(form.supplierFee),
        sellingPrice: num(form.sellingPrice),
      }),
    onSuccess: () => {
      toast.success("Standard fare saved");
      setForm(empty);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["airline-fares"] });
    },
    onError: (error: Error) =>
      toast.error("Could not save the fare", { description: error.message }),
  });

  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Standard fare — {airlineName}</DialogTitle>
          <DialogDescription>
            Saving a route and its usual prices fills them in automatically the next time someone
            books it. Saving the same route again updates the figures.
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
            <Label htmlFor="f-origin">
              From <span className="text-destructive">*</span>
            </Label>
            <Input
              id="f-origin"
              required
              value={form.origin}
              onChange={(e) => set("origin")(e.target.value.toUpperCase())}
              placeholder="DAC"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-destination">
              To <span className="text-destructive">*</span>
            </Label>
            <Input
              id="f-destination"
              required
              value={form.destination}
              onChange={(e) => set("destination")(e.target.value.toUpperCase())}
              placeholder="DXB"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-cabin">Class</Label>
            <Select value={form.cabinClass} onValueChange={set("cabinClass")}>
              <SelectTrigger id="f-cabin">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CABIN_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-trip">Trip type</Label>
            <Select value={form.tripType} onValueChange={set("tripType")}>
              <SelectTrigger id="f-trip">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TRIP_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-base">Supplier base fare</Label>
            <Input
              id="f-base"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierBaseFare}
              onChange={(e) => set("supplierBaseFare")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-tax">Supplier tax</Label>
            <Input
              id="f-tax"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierTax}
              onChange={(e) => set("supplierTax")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-fee">Supplier fee</Label>
            <Input
              id="f-fee"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierFee}
              onChange={(e) => set("supplierFee")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="f-selling">Usual selling price</Label>
            <Input
              id="f-selling"
              type="number"
              min="0"
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save fare"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
