import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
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
import { clientsQuery, money } from "@/lib/clients";
import {
  QUOTE_SERVICE_LABELS,
  createQuotation,
  nextQuoteNo,
  quoteTotal,
  type QuoteItem,
  type QuoteService,
  type Quotation,
} from "@/lib/quotations";
import { localDateISO } from "@/lib/utils";

const emptyItem: QuoteItem = { description: "", qty: 1, unit_price: 0 };

export function NewQuotationDialog({
  orgId,
  currency,
  existing,
}: {
  orgId: string;
  currency: string;
  existing: Quotation[];
}) {
  const [open, setOpen] = useState(false);
  const clients = useQuery({ ...clientsQuery(orgId, ""), enabled: open });
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState("");
  const [service, setService] = useState<QuoteService>("air");
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [pax, setPax] = useState("1");
  const [validUntil, setValidUntil] = useState(localDateISO(7));
  const [items, setItems] = useState<QuoteItem[]>([{ ...emptyItem }]);
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");

  const totals = quoteTotal({ items, discount: Number(discount) || 0 });

  const reset = () => {
    setClientId("");
    setService("air");
    setTitle("");
    setDestination("");
    setTravelDate("");
    setPax("1");
    setValidUntil(localDateISO(7));
    setItems([{ ...emptyItem }]);
    setDiscount("0");
    setNotes("");
  };

  const mutation = useMutation({
    mutationFn: () => {
      const client = clients.data?.find((c) => c.id === clientId);
      return createQuotation(orgId, {
        quote_no: nextQuoteNo(existing, new Date().getFullYear()),
        client_id: client?.id ?? null,
        client_name: client?.name ?? "",
        service,
        title: title.trim(),
        destination: destination.trim(),
        travel_date: travelDate || null,
        pax: Math.max(1, Number(pax) || 1),
        valid_until: validUntil,
        status: "draft",
        items: items.filter((i) => i.description.trim()),
        discount: Number(discount) || 0,
        notes,
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: (q) => {
      void queryClient.invalidateQueries({ queryKey: ["quotations"] });
      toast.success(`Quotation ${q.quote_no} saved as a draft`);
      reset();
      setOpen(false);
    },
  });

  const setItem = (index: number, patch: Partial<QuoteItem>) =>
    setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          New quotation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New quotation</DialogTitle>
          <DialogDescription>
            Price a trip for a client. Send it, then turn it into a booking once they accept.
          </DialogDescription>
        </DialogHeader>
        <form
          id="new-quotation"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!clientId) {
              toast.error("Choose a client");
              return;
            }
            if (!title.trim()) {
              toast.error("Give the quotation a title");
              return;
            }
            if (!items.some((i) => i.description.trim() && i.unit_price > 0)) {
              toast.error("Add at least one priced line");
              return;
            }
            mutation.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder={clients.isLoading ? "Loading…" : "Choose a client"} />
              </SelectTrigger>
              <SelectContent>
                {clients.data?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} · {c.client_code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Service</Label>
            <Select value={service} onValueChange={(v) => setService(v as QuoteService)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(QUOTE_SERVICE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="q-title">Title</Label>
            <Input
              id="q-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Kuala Lumpur 4 nights, couple"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-dest">Destination</Label>
            <Input
              id="q-dest"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="q-date">Travel date</Label>
              <Input
                id="q-date"
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="q-pax">Travellers</Label>
              <Input
                id="q-pax"
                type="number"
                min={1}
                value={pax}
                onChange={(e) => setPax(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label>Price lines ({currency})</Label>
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_4rem_7rem_auto] gap-2">
                <Input
                  aria-label="Description"
                  placeholder="Description"
                  value={it.description}
                  onChange={(e) => setItem(i, { description: e.target.value })}
                />
                <Input
                  aria-label="Quantity"
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => setItem(i, { qty: Number(e.target.value) || 1 })}
                />
                <Input
                  aria-label="Unit price"
                  type="number"
                  min={0}
                  value={it.unit_price || ""}
                  placeholder="Price"
                  onChange={(e) => setItem(i, { unit_price: Number(e.target.value) || 0 })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove line"
                  disabled={items.length === 1}
                  onClick={() => setItems((list) => list.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setItems((l) => [...l, { ...emptyItem }])}
            >
              <Plus />
              Add line
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="q-discount">Discount</Label>
            <Input
              id="q-discount"
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-valid">Valid until</Label>
            <Input
              id="q-valid"
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="q-notes">Notes for the client</Label>
            <Textarea
              id="q-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <p className="text-right text-sm sm:col-span-2">
            Total{" "}
            <span className="text-base font-semibold tabular-nums">
              {money(totals.total, currency)}
            </span>
          </p>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="new-quotation" disabled={mutation.isPending}>
            Save draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
