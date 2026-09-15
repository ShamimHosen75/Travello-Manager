import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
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
import { clientsQuery, money, passengersQuery } from "@/lib/clients";
import { PACKAGE_TYPES, createPackage } from "@/lib/packages";
import { suppliersQuery } from "@/lib/suppliers";

const empty = {
  clientId: "",
  passengerId: "",
  supplierId: "",
  title: "",
  destination: "",
  packageType: "",
  pax: "1",
  startDate: "",
  endDate: "",
  bookingDate: "",
  hotelCost: "",
  transportCost: "",
  otherCost: "",
  supplierFee: "",
  serviceCharge: "",
  discount: "",
  directExpense: "",
  sellingPrice: "",
  status: "draft" as "draft" | "confirmed",
  remarks: "",
};

export function NewPackageDialog({
  orgId,
  currency,
  clientId,
}: {
  orgId: string;
  currency: string;
  clientId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty, clientId: clientId ?? "" });
  const queryClient = useQueryClient();

  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open && !clientId });
  const passengers = useQuery({
    ...passengersQuery(orgId, form.clientId),
    enabled: open && !!form.clientId,
  });
  const suppliers = useQuery({ ...suppliersQuery(orgId, ""), enabled: open });

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const supplierCost =
    num(form.hotelCost) + num(form.transportCost) + num(form.otherCost) + num(form.supplierFee);
  const profit =
    num(form.sellingPrice) - supplierCost - num(form.discount) - num(form.directExpense);

  const mutation = useMutation({
    mutationFn: () => {
      if (!form.clientId) throw new Error("Choose the client this booking is for.");
      if (!form.title.trim()) throw new Error("Give the package a name.");
      return createPackage({
        orgId,
        clientId: form.clientId,
        title: form.title,
        pax: Math.max(Number(form.pax) || 1, 1),
        hotelCost: num(form.hotelCost),
        transportCost: num(form.transportCost),
        otherCost: num(form.otherCost),
        supplierFee: num(form.supplierFee),
        serviceCharge: num(form.serviceCharge),
        discount: num(form.discount),
        directExpense: num(form.directExpense),
        sellingPrice: num(form.sellingPrice),
        status: form.status,
        ...(form.passengerId ? { passengerId: form.passengerId } : {}),
        ...(form.supplierId ? { supplierId: form.supplierId } : {}),
        ...(form.destination ? { destination: form.destination } : {}),
        ...(form.packageType ? { packageType: form.packageType } : {}),
        ...(form.startDate ? { startDate: form.startDate } : {}),
        ...(form.endDate ? { endDate: form.endDate } : {}),
        ...(form.bookingDate ? { bookingDate: form.bookingDate } : {}),
        ...(form.remarks ? { remarks: form.remarks } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Package booking recorded");
      setForm({ ...empty, clientId: clientId ?? "" });
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["packages"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-charts"] });
    },
    onError: (error: Error) =>
      toast.error("Could not save the booking", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New package
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New package booking</DialogTitle>
          <DialogDescription>
            Cost and profit are worked out and stored by the server from the figures below.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          {!clientId && (
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="pk-client">Client</Label>
              <Select
                value={form.clientId}
                onValueChange={(v) => setForm((f) => ({ ...f, clientId: v, passengerId: "" }))}
              >
                <SelectTrigger id="pk-client">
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

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="pk-title">Package name</Label>
            <Input
              id="pk-title"
              required
              placeholder="e.g. 7-day Umrah package"
              value={form.title}
              onChange={(e) => set("title")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-traveller">Lead traveller</Label>
            <Select value={form.passengerId} onValueChange={set("passengerId")}>
              <SelectTrigger id="pk-traveller">
                <SelectValue placeholder={form.clientId ? "Optional" : "Choose a client first"} />
              </SelectTrigger>
              <SelectContent>
                {(passengers.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.full_name}
                    {p.passport_no ? ` · ${p.passport_no}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-supplier">Supplier / tour operator</Label>
            <Select value={form.supplierId} onValueChange={set("supplierId")}>
              <SelectTrigger id="pk-supplier">
                <SelectValue placeholder="Optional" />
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

          <div className="grid gap-2">
            <Label htmlFor="pk-dest">Destination</Label>
            <Input
              id="pk-dest"
              placeholder="e.g. Saudi Arabia"
              value={form.destination}
              onChange={(e) => set("destination")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-type">Package type</Label>
            <Select value={form.packageType} onValueChange={set("packageType")}>
              <SelectTrigger id="pk-type">
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                {PACKAGE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-pax">Travellers</Label>
            <Input
              id="pk-pax"
              type="number"
              min="1"
              step="1"
              value={form.pax}
              onChange={(e) => set("pax")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-booking">Booking date</Label>
            <Input
              id="pk-booking"
              type="date"
              value={form.bookingDate}
              onChange={(e) => set("bookingDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-start">Travel from</Label>
            <Input
              id="pk-start"
              type="date"
              value={form.startDate}
              onChange={(e) => set("startDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-end">Travel to</Label>
            <Input
              id="pk-end"
              type="date"
              value={form.endDate}
              onChange={(e) => set("endDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-hotel">Hotel cost</Label>
            <Input
              id="pk-hotel"
              type="number"
              min="0"
              step="0.01"
              value={form.hotelCost}
              onChange={(e) => set("hotelCost")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-transport">Transport cost</Label>
            <Input
              id="pk-transport"
              type="number"
              min="0"
              step="0.01"
              value={form.transportCost}
              onChange={(e) => set("transportCost")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-other">Other cost</Label>
            <Input
              id="pk-other"
              type="number"
              min="0"
              step="0.01"
              value={form.otherCost}
              onChange={(e) => set("otherCost")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-sfee">Supplier fee</Label>
            <Input
              id="pk-sfee"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierFee}
              onChange={(e) => set("supplierFee")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-service">Your service charge</Label>
            <Input
              id="pk-service"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceCharge}
              onChange={(e) => set("serviceCharge")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-discount">Discount</Label>
            <Input
              id="pk-discount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount}
              onChange={(e) => set("discount")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-direct">Direct expense</Label>
            <Input
              id="pk-direct"
              type="number"
              min="0"
              step="0.01"
              value={form.directExpense}
              onChange={(e) => set("directExpense")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-selling">Selling price</Label>
            <Input
              id="pk-selling"
              type="number"
              min="0"
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pk-status">Start as</Label>
            <Select
              value={form.status}
              onValueChange={(v) => setForm((f) => ({ ...f, status: v as "draft" | "confirmed" }))}
            >
              <SelectTrigger id="pk-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft — still being planned</SelectItem>
                <SelectItem value="confirmed">Confirmed with the supplier</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="pk-remarks">Remarks</Label>
            <Textarea
              id="pk-remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => set("remarks")(e.target.value)}
            />
          </div>

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
            Cost {money(supplierCost, currency)} · expected profit {money(profit, currency)}. The
            server recalculates both when saving.
          </p>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
