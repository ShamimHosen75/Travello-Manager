import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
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
import { airlinesQuery } from "@/lib/airlines";
import { createBooking } from "@/lib/bookings";
import { clientsQuery, money, passengersQuery } from "@/lib/clients";
import { CABIN_LABELS, TRIP_LABELS, type CabinClass, type TripType } from "@/lib/tickets";

type Props = { orgId: string; currency: string; clientId?: string };

const empty = {
  clientId: "",
  passengerId: "",
  airlineId: "",
  pnr: "",
  gds: "",
  cabinClass: "economy" as CabinClass,
  tripType: "oneway" as TripType,
  origin: "",
  destination: "",
  pax: "1",
  bookingDate: "",
  departureDate: "",
  returnDate: "",
  hotelName: "",
  hotelCheckIn: "",
  hotelCheckOut: "",
  holdDeadline: "",
  quotedFare: "",
  estimatedCost: "",
  status: "inquiry" as "inquiry" | "held" | "confirmed",
  remarks: "",
};

export function NewBookingDialog({ orgId, currency, clientId }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty, clientId: clientId ?? "" });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open && !clientId });
  const passengers = useQuery({
    ...passengersQuery(orgId, form.clientId),
    enabled: open && !!form.clientId,
  });
  const airlines = useQuery({ ...airlinesQuery(orgId, ""), enabled: open });

  const num = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const pax = Math.max(1, Math.floor(num(form.pax) || 1));
  const expected = (num(form.quotedFare) - num(form.estimatedCost)) * pax;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!form.clientId) throw new Error("Choose the client this booking is for.");
      return createBooking({
        orgId,
        clientId: form.clientId,
        cabinClass: form.cabinClass,
        tripType: form.tripType,
        pax,
        quotedFare: num(form.quotedFare),
        estimatedCost: num(form.estimatedCost),
        status: form.status,
        ...(form.passengerId ? { passengerId: form.passengerId } : {}),
        ...(form.airlineId ? { airlineId: form.airlineId } : {}),
        ...(form.pnr ? { pnr: form.pnr } : {}),
        ...(form.gds ? { gds: form.gds } : {}),
        ...(form.origin ? { origin: form.origin } : {}),
        ...(form.destination ? { destination: form.destination } : {}),
        ...(form.bookingDate ? { bookingDate: form.bookingDate } : {}),
        ...(form.departureDate ? { departureDate: form.departureDate } : {}),
        ...(form.returnDate ? { returnDate: form.returnDate } : {}),
        ...(form.hotelName.trim() ? { hotelName: form.hotelName.trim() } : {}),
        ...(form.hotelCheckIn ? { hotelCheckIn: form.hotelCheckIn } : {}),
        ...(form.hotelCheckOut ? { hotelCheckOut: form.hotelCheckOut } : {}),
        ...(form.holdDeadline
          ? { holdDeadline: new Date(form.holdDeadline).toISOString() }
          : {}),
        ...(form.remarks ? { remarks: form.remarks } : {}),
      });
    },
    onSuccess: (bookingId) => {
      toast.success("Booking saved");
      setForm({ ...empty, clientId: clientId ?? "" });
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      void navigate({
        to: "/booking-confirmation/$bookingId",
        params: { bookingId },
      });
    },
    onError: (error: Error) =>
      toast.error("Could not save the booking", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New booking
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New flight booking</DialogTitle>
          <DialogDescription>
            Hold a seat for a client before the ticket is issued. Nothing is charged until you issue
            the ticket from this booking.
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
              <Label htmlFor="bk-client">Client</Label>
              <Select
                value={form.clientId}
                onValueChange={(v) => setForm((f) => ({ ...f, clientId: v, passengerId: "" }))}
              >
                <SelectTrigger id="bk-client">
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

          <div className="grid gap-2">
            <Label htmlFor="bk-passenger">Passenger</Label>
            <Select value={form.passengerId} onValueChange={set("passengerId")}>
              <SelectTrigger id="bk-passenger">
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
            <Label htmlFor="bk-airline">Airline</Label>
            <Select value={form.airlineId} onValueChange={set("airlineId")}>
              <SelectTrigger id="bk-airline">
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                {(airlines.data ?? []).map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                    {a.iata_code ? ` · ${a.iata_code}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-pnr">PNR</Label>
            <Input id="bk-pnr" value={form.pnr} onChange={(e) => set("pnr")(e.target.value)} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-gds">Booking channel / GDS</Label>
            <Input
              id="bk-gds"
              placeholder="Amadeus, Sabre, airline site…"
              value={form.gds}
              onChange={(e) => set("gds")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-origin">From</Label>
            <Input
              id="bk-origin"
              placeholder="DAC"
              value={form.origin}
              onChange={(e) => set("origin")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-destination">To</Label>
            <Input
              id="bk-destination"
              placeholder="DXB"
              value={form.destination}
              onChange={(e) => set("destination")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-cabin">Class</Label>
            <Select
              value={form.cabinClass}
              onValueChange={(v) => setForm((f) => ({ ...f, cabinClass: v as CabinClass }))}
            >
              <SelectTrigger id="bk-cabin">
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
            <Label htmlFor="bk-trip">Trip</Label>
            <Select
              value={form.tripType}
              onValueChange={(v) => setForm((f) => ({ ...f, tripType: v as TripType }))}
            >
              <SelectTrigger id="bk-trip">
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
            <Label htmlFor="bk-pax">Passengers</Label>
            <Input
              id="bk-pax"
              type="number"
              min="1"
              step="1"
              value={form.pax}
              onChange={(e) => set("pax")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-date">Booking date</Label>
            <Input
              id="bk-date"
              type="date"
              value={form.bookingDate}
              onChange={(e) => set("bookingDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-departure">Departure</Label>
            <Input
              id="bk-departure"
              type="date"
              value={form.departureDate}
              onChange={(e) => set("departureDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-return">Return</Label>
            <Input
              id="bk-return"
              type="date"
              value={form.returnDate}
              onChange={(e) => set("returnDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="bk-hotel-name">Hotel name</Label>
            <Input
              id="bk-hotel-name"
              placeholder="Optional hotel property"
              value={form.hotelName}
              onChange={(e) => set("hotelName")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-hotel-check-in">Hotel check-in</Label>
            <Input
              id="bk-hotel-check-in"
              type="date"
              value={form.hotelCheckIn}
              onChange={(e) => set("hotelCheckIn")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-hotel-check-out">Hotel check-out</Label>
            <Input
              id="bk-hotel-check-out"
              type="date"
              min={form.hotelCheckIn || undefined}
              value={form.hotelCheckOut}
              onChange={(e) => set("hotelCheckOut")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-hold">Hold expires</Label>
            <Input
              id="bk-hold"
              type="datetime-local"
              value={form.holdDeadline}
              onChange={(e) => set("holdDeadline")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-quoted">Quoted fare per passenger</Label>
            <Input
              id="bk-quoted"
              type="number"
              min="0"
              step="0.01"
              value={form.quotedFare}
              onChange={(e) => set("quotedFare")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-cost">Estimated cost per passenger</Label>
            <Input
              id="bk-cost"
              type="number"
              min="0"
              step="0.01"
              value={form.estimatedCost}
              onChange={(e) => set("estimatedCost")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="bk-status">Start as</Label>
            <Select
              value={form.status}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, status: v as "inquiry" | "held" | "confirmed" }))
              }
            >
              <SelectTrigger id="bk-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inquiry">Inquiry — client is still deciding</SelectItem>
                <SelectItem value="held">On hold — seat blocked with the airline</SelectItem>
                <SelectItem value="confirmed">Confirmed — ready to ticket</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="bk-remarks">Remarks</Label>
            <Textarea
              id="bk-remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => set("remarks")(e.target.value)}
            />
          </div>

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
            Quoted total {money(num(form.quotedFare) * pax, currency)} for {pax} passenger
            {pax > 1 ? "s" : ""} · expected margin {money(expected, currency)}. These are estimates
            only; the real figures are set when you issue the ticket.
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
