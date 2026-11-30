import { useEffect, useRef, useState } from "react";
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
import { airlineFaresQuery, airlinesQuery, matchFare } from "@/lib/airlines";
import { clientsQuery, money, passengersQuery } from "@/lib/clients";
import {
  CABIN_LABELS,
  TRIP_LABELS,
  createTicket,
  type CabinClass,
  type TripType,
} from "@/lib/tickets";

type Props = {
  orgId: string;
  currency: string;
  /** When set, the client is fixed and the picker is hidden. */
  clientId?: string;
  clientName?: string;
  variant?: "default" | "outline";
  size?: "sm" | "default";
};

const empty = {
  clientId: "",
  passengerId: "",
  pnr: "",
  airlineId: "",
  airlineName: "",
  airlineIata: "",
  gds: "",
  cabinClass: "economy" as CabinClass,
  origin: "",
  destination: "",
  tripType: "oneway" as TripType,
  issueDate: "",
  departureDate: "",
  returnDate: "",
  supplierBaseFare: "",
  supplierTax: "",
  supplierFee: "",
  serviceCharge: "",
  discount: "",
  directExpense: "",
  sellingPrice: "",
  status: "issued" as "booked" | "issued",
  remarks: "",
};

export function NewTicketDialog({
  orgId,
  currency,
  clientId,
  clientName,
  variant = "default",
  size = "default",
}: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty, clientId: clientId ?? "" });
  const queryClient = useQueryClient();

  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open && !clientId });
  const selectedClient = clientId ?? form.clientId;
  const passengers = useQuery({
    ...passengersQuery(orgId, selectedClient),
    enabled: open && !!selectedClient,
  });

  const airlines = useQuery({ ...airlinesQuery(orgId, ""), enabled: open });
  const fares = useQuery({
    ...airlineFaresQuery(orgId, form.airlineId || undefined),
    enabled: open && !!form.airlineId,
  });
  const fare = form.airlineId
    ? matchFare(fares.data, {
        origin: form.origin,
        destination: form.destination,
        cabinClass: form.cabinClass,
        tripType: form.tripType,
      })
    : undefined;
  const appliedFare = useRef<string | null>(null);

  // Pre-fill the saved standard fare once per matching route, leaving manual edits alone.
  useEffect(() => {
    if (!fare) {
      appliedFare.current = null;
      return;
    }
    if (appliedFare.current === fare.id) return;
    appliedFare.current = fare.id;
    setForm((f) => ({
      ...f,
      supplierBaseFare: String(fare.supplier_base_fare),
      supplierTax: String(fare.supplier_tax),
      supplierFee: String(fare.supplier_fee),
      sellingPrice: f.sellingPrice.trim() === "" ? String(fare.selling_price) : f.sellingPrice,
    }));
  }, [fare]);

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const supplierCost = num(form.supplierBaseFare) + num(form.supplierTax) + num(form.supplierFee);
  const profit =
    num(form.sellingPrice) - supplierCost - num(form.discount) - num(form.directExpense);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedClient) throw new Error("Choose a client first.");
      return createTicket({
        orgId,
        clientId: selectedClient,
        cabinClass: form.cabinClass,
        tripType: form.tripType,
        supplierBaseFare: num(form.supplierBaseFare),
        supplierTax: num(form.supplierTax),
        supplierFee: num(form.supplierFee),
        serviceCharge: num(form.serviceCharge),
        discount: num(form.discount),
        directExpense: num(form.directExpense),
        sellingPrice: num(form.sellingPrice),
        status: form.status,
        ...(form.passengerId ? { passengerId: form.passengerId } : {}),
        ...(form.pnr ? { pnr: form.pnr } : {}),
        ...(form.airlineId ? { airlineId: form.airlineId } : {}),
        ...(form.airlineName ? { airlineName: form.airlineName } : {}),
        ...(form.airlineIata ? { airlineIata: form.airlineIata } : {}),
        ...(form.gds ? { gds: form.gds } : {}),
        ...(form.origin ? { origin: form.origin } : {}),
        ...(form.destination ? { destination: form.destination } : {}),
        ...(form.issueDate ? { issueDate: form.issueDate } : {}),
        ...(form.departureDate ? { departureDate: form.departureDate } : {}),
        ...(form.returnDate ? { returnDate: form.returnDate } : {}),
        ...(form.remarks ? { remarks: form.remarks } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Ticket saved", {
        description: clientName ? `Recorded against ${clientName}.` : undefined,
      });
      setForm({ ...empty, clientId: clientId ?? "" });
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
        <Button variant={variant} size={size}>
          <Plane className="mr-1 h-4 w-4" /> New ticket
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>New ticket{clientName ? ` for ${clientName}` : ""}</DialogTitle>
          <DialogDescription>
            Supplier cost and profit are recalculated and stored by the server from the figures
            below.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          {!clientId && (
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="t-client">
                Client <span className="text-destructive">*</span>
              </Label>
              <Select value={form.clientId} onValueChange={set("clientId")}>
                <SelectTrigger id="t-client">
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  {(clients.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} · {c.client_code}
                    </SelectItem>
                  ))}
                  {(clients.data ?? []).length === 0 && (
                    <div className="px-2 py-3 text-xs text-muted-foreground">No clients yet.</div>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="t-passenger">Passenger</Label>
            <Select value={form.passengerId} onValueChange={set("passengerId")}>
              <SelectTrigger id="t-passenger">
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
                    No passengers saved for this client.
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-pnr">PNR</Label>
            <Input id="t-pnr" value={form.pnr} onChange={(e) => set("pnr")(e.target.value)} />
          </div>

          {(airlines.data ?? []).length > 0 ? (
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="t-airline">Airline</Label>
              <Select value={form.airlineId} onValueChange={set("airlineId")}>
                <SelectTrigger id="t-airline">
                  <SelectValue placeholder="Choose an airline" />
                </SelectTrigger>
                <SelectContent>
                  {airlines.data!.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                      {a.iata_code ? ` · ${a.iata_code}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <div className="grid gap-2">
                <Label htmlFor="t-airline">Airline</Label>
                <Input
                  id="t-airline"
                  value={form.airlineName}
                  onChange={(e) => set("airlineName")(e.target.value)}
                  placeholder="Biman Bangladesh"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="t-iata">Airline code</Label>
                <Input
                  id="t-iata"
                  maxLength={3}
                  value={form.airlineIata}
                  onChange={(e) => set("airlineIata")(e.target.value.toUpperCase())}
                  placeholder="BG"
                />
              </div>
            </>
          )}

          <div className="grid gap-2">
            <Label htmlFor="t-cabin">Class</Label>
            <Select value={form.cabinClass} onValueChange={set("cabinClass")}>
              <SelectTrigger id="t-cabin">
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
            <Label htmlFor="t-trip">Trip type</Label>
            <Select value={form.tripType} onValueChange={set("tripType")}>
              <SelectTrigger id="t-trip">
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
            <Label htmlFor="t-gds">Booking channel</Label>
            <Input
              id="t-gds"
              value={form.gds}
              onChange={(e) => set("gds")(e.target.value)}
              placeholder="Sabre, Galileo, airline portal…"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-origin">From</Label>
            <Input
              id="t-origin"
              value={form.origin}
              onChange={(e) => set("origin")(e.target.value)}
              placeholder="DAC"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-destination">To</Label>
            <Input
              id="t-destination"
              value={form.destination}
              onChange={(e) => set("destination")(e.target.value)}
              placeholder="DXB"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-issue">Issue date</Label>
            <Input
              id="t-issue"
              type="date"
              value={form.issueDate}
              onChange={(e) => set("issueDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-departure">Departure</Label>
            <Input
              id="t-departure"
              type="date"
              value={form.departureDate}
              onChange={(e) => set("departureDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-return">Return</Label>
            <Input
              id="t-return"
              type="date"
              value={form.returnDate}
              onChange={(e) => set("returnDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-base">Supplier base fare</Label>
            <Input
              id="t-base"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierBaseFare}
              onChange={(e) => set("supplierBaseFare")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-tax">Supplier tax</Label>
            <Input
              id="t-tax"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierTax}
              onChange={(e) => set("supplierTax")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-fee">Supplier fee</Label>
            <Input
              id="t-fee"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierFee}
              onChange={(e) => set("supplierFee")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-service">Service charge</Label>
            <Input
              id="t-service"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceCharge}
              onChange={(e) => set("serviceCharge")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-discount">Discount</Label>
            <Input
              id="t-discount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount}
              onChange={(e) => set("discount")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-direct">Direct expense</Label>
            <Input
              id="t-direct"
              type="number"
              min="0"
              step="0.01"
              value={form.directExpense}
              onChange={(e) => set("directExpense")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-selling">
              Selling price <span className="text-destructive">*</span>
            </Label>
            <Input
              id="t-selling"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="t-status">Booking status</Label>
            <Select value={form.status} onValueChange={set("status")}>
              <SelectTrigger id="t-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="booked">Booked (not yet issued)</SelectItem>
                <SelectItem value="issued">Issued</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-3">
            <Label htmlFor="t-remarks">Remarks</Label>
            <Textarea
              id="t-remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => set("remarks")(e.target.value)}
            />
          </div>

          {fare && (
            <p className="text-xs text-muted-foreground sm:col-span-3">
              Filled in from the saved standard fare for {fare.origin} → {fare.destination}. You can
              still change any figure.
            </p>
          )}

          <div className="rounded-md bg-muted px-3 py-2 text-sm sm:col-span-3">
            Supplier cost <span className="font-semibold">{money(supplierCost, currency)}</span> ·
            expected profit <span className="font-semibold">{money(profit, currency)}</span>{" "}
            <span className="text-xs text-muted-foreground">
              (the server stores its own calculated figure)
            </span>
          </div>

          <DialogFooter className="sm:col-span-3">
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
