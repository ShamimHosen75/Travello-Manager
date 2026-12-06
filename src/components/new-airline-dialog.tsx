import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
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
import { createAirline } from "@/lib/airlines";
import { suppliersQuery } from "@/lib/suppliers";

const empty = {
  name: "",
  iataCode: "",
  icaoCode: "",
  country: "",
  defaultSupplierId: "",
  notes: "",
};

export function NewAirlineDialog({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();
  const suppliers = useQuery({ ...suppliersQuery(orgId, ""), enabled: open });

  const mutation = useMutation({
    mutationFn: () =>
      createAirline({
        orgId,
        name: form.name,
        ...(form.iataCode ? { iataCode: form.iataCode } : {}),
        ...(form.icaoCode ? { icaoCode: form.icaoCode } : {}),
        ...(form.country ? { country: form.country } : {}),
        ...(form.defaultSupplierId ? { defaultSupplierId: form.defaultSupplierId } : {}),
        ...(form.notes ? { notes: form.notes } : {}),
      }),
    onSuccess: () => {
      toast.success("Airline added");
      setForm(empty);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["airlines"] });
    },
    onError: (error: Error) =>
      toast.error("Could not add the airline", { description: error.message }),
  });

  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1 h-4 w-4" /> New airline
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New airline</DialogTitle>
          <DialogDescription>
            Airlines you add here can be picked on a ticket, so the name and code are always spelled
            the same way.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="a-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="a-name"
              required
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
              placeholder="Biman Bangladesh Airlines"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-iata">Airline code</Label>
            <Input
              id="a-iata"
              maxLength={3}
              value={form.iataCode}
              onChange={(e) => set("iataCode")(e.target.value.toUpperCase())}
              placeholder="BG"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-icao">Three-letter code</Label>
            <Input
              id="a-icao"
              maxLength={4}
              value={form.icaoCode}
              onChange={(e) => set("icaoCode")(e.target.value.toUpperCase())}
              placeholder="BBC"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-country">Country</Label>
            <Input
              id="a-country"
              value={form.country}
              onChange={(e) => set("country")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-supplier">Usually bought from</Label>
            <Select value={form.defaultSupplierId} onValueChange={set("defaultSupplierId")}>
              <SelectTrigger id="a-supplier">
                <SelectValue placeholder="No default supplier" />
              </SelectTrigger>
              <SelectContent>
                {(suppliers.data ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
                {(suppliers.data ?? []).length === 0 && (
                  <div className="px-2 py-3 text-xs text-muted-foreground">No suppliers yet.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="a-notes">Notes</Label>
            <Textarea
              id="a-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes")(e.target.value)}
            />
          </div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save airline"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
