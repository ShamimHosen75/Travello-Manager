import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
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
import { SUPPLIER_TYPE_LABELS, createSupplier, type SupplierType } from "@/lib/suppliers";

const empty = {
  name: "",
  type: "airline" as SupplierType,
  contactPerson: "",
  phone: "",
  email: "",
  country: "",
  address: "",
  openingBalance: "",
  creditLimit: "",
  notes: "",
};

export function NewSupplierDialog({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      createSupplier({
        orgId,
        name: form.name.trim(),
        type: form.type,
        contactPerson: form.contactPerson,
        phone: form.phone,
        email: form.email,
        country: form.country,
        address: form.address,
        openingBalance: form.openingBalance ? Number(form.openingBalance) : 0,
        creditLimit: form.creditLimit ? Number(form.creditLimit) : 0,
        notes: form.notes,
      }),
    onSuccess: () => {
      toast.success("Supplier added");
      setForm(empty);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier-payables"] });
    },
    onError: (error: Error) =>
      toast.error("Could not add the supplier", { description: error.message }),
  });

  const set = (key: keyof typeof empty) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Building2 className="mr-1 h-4 w-4" /> New supplier
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New supplier</DialogTitle>
          <DialogDescription>
            A supplier code is generated automatically. Any opening amount owed is posted to the
            books.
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
            <Label htmlFor="s-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="s-name"
              required
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-type">Type</Label>
            <Select value={form.type} onValueChange={(v) => set("type")(v)}>
              <SelectTrigger id="s-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SUPPLIER_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-contact">Contact person</Label>
            <Input
              id="s-contact"
              value={form.contactPerson}
              onChange={(e) => set("contactPerson")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-phone">Phone</Label>
            <Input id="s-phone" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-email">Email</Label>
            <Input
              id="s-email"
              type="email"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-country">Country</Label>
            <Input
              id="s-country"
              value={form.country}
              onChange={(e) => set("country")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-open">Opening amount owed</Label>
            <Input
              id="s-open"
              type="number"
              min="0"
              step="0.01"
              value={form.openingBalance}
              onChange={(e) => set("openingBalance")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="s-credit">Credit limit</Label>
            <Input
              id="s-credit"
              type="number"
              min="0"
              step="0.01"
              value={form.creditLimit}
              onChange={(e) => set("creditLimit")(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="s-address">Address</Label>
            <Input
              id="s-address"
              value={form.address}
              onChange={(e) => set("address")(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="s-notes">Notes</Label>
            <Textarea
              id="s-notes"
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
              {mutation.isPending ? "Saving…" : "Save supplier"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
