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
import { suppliersQuery } from "@/lib/suppliers";
import { ENTRY_TYPES, createVisaApplication } from "@/lib/visa";

type Props = { orgId: string; currency: string; clientId?: string };

const empty = {
  clientId: "",
  passengerId: "",
  supplierId: "",
  country: "",
  visaType: "",
  entryType: "",
  embassy: "",
  supplierRef: "",
  appliedDate: "",
  expectedDate: "",
  embassyFee: "",
  supplierFee: "",
  serviceCharge: "",
  discount: "",
  directExpense: "",
  sellingPrice: "",
  status: "draft" as "draft" | "submitted",
  remarks: "",
};

export function NewVisaDialog({ orgId, currency, clientId }: Props) {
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

  const supplierCost = num(form.embassyFee) + num(form.supplierFee);
  const profit =
    num(form.sellingPrice) - supplierCost - num(form.discount) - num(form.directExpense);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!form.clientId) throw new Error("Choose the client this application is for.");
      if (!form.country.trim()) throw new Error("Enter the destination country.");
      return createVisaApplication({
        orgId,
        clientId: form.clientId,
        country: form.country,
        embassyFee: num(form.embassyFee),
        supplierFee: num(form.supplierFee),
        serviceCharge: num(form.serviceCharge),
        discount: num(form.discount),
        directExpense: num(form.directExpense),
        sellingPrice: num(form.sellingPrice),
        status: form.status,
        ...(form.passengerId ? { passengerId: form.passengerId } : {}),
        ...(form.supplierId ? { supplierId: form.supplierId } : {}),
        ...(form.visaType ? { visaType: form.visaType } : {}),
        ...(form.entryType ? { entryType: form.entryType } : {}),
        ...(form.embassy ? { embassy: form.embassy } : {}),
        ...(form.supplierRef ? { supplierRef: form.supplierRef } : {}),
        ...(form.appliedDate ? { appliedDate: form.appliedDate } : {}),
        ...(form.expectedDate ? { expectedDate: form.expectedDate } : {}),
        ...(form.remarks ? { remarks: form.remarks } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Visa application recorded");
      setForm({ ...empty, clientId: clientId ?? "" });
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["visas"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not save the application", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New application
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New visa application</DialogTitle>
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
              <Label htmlFor="va-client">Client</Label>
              <Select
                value={form.clientId}
                onValueChange={(v) => setForm((f) => ({ ...f, clientId: v, passengerId: "" }))}
              >
                <SelectTrigger id="va-client">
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
            <Label htmlFor="va-passenger">Applicant</Label>
            <Select value={form.passengerId} onValueChange={set("passengerId")}>
              <SelectTrigger id="va-passenger">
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
            <Label htmlFor="va-country">Destination country</Label>
            <Input
              id="va-country"
              required
              placeholder="e.g. UAE"
              value={form.country}
              onChange={(e) => set("country")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-type">Visa type</Label>
            <Input
              id="va-type"
              placeholder="Tourist, work, student…"
              value={form.visaType}
              onChange={(e) => set("visaType")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-entry">Entry</Label>
            <Select value={form.entryType} onValueChange={set("entryType")}>
              <SelectTrigger id="va-entry">
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                {ENTRY_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-embassy">Embassy / visa centre</Label>
            <Input
              id="va-embassy"
              value={form.embassy}
              onChange={(e) => set("embassy")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-supplier">Supplier / agent</Label>
            <Select value={form.supplierId} onValueChange={set("supplierId")}>
              <SelectTrigger id="va-supplier">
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
            <Label htmlFor="va-ref">Supplier reference</Label>
            <Input
              id="va-ref"
              value={form.supplierRef}
              onChange={(e) => set("supplierRef")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-applied">Application date</Label>
            <Input
              id="va-applied"
              type="date"
              value={form.appliedDate}
              onChange={(e) => set("appliedDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-expected">Expected decision</Label>
            <Input
              id="va-expected"
              type="date"
              value={form.expectedDate}
              onChange={(e) => set("expectedDate")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-embassy-fee">Embassy fee</Label>
            <Input
              id="va-embassy-fee"
              type="number"
              min="0"
              step="0.01"
              value={form.embassyFee}
              onChange={(e) => set("embassyFee")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-supplier-fee">Supplier fee</Label>
            <Input
              id="va-supplier-fee"
              type="number"
              min="0"
              step="0.01"
              value={form.supplierFee}
              onChange={(e) => set("supplierFee")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-service">Your service charge</Label>
            <Input
              id="va-service"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceCharge}
              onChange={(e) => set("serviceCharge")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-discount">Discount</Label>
            <Input
              id="va-discount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount}
              onChange={(e) => set("discount")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-direct">Direct expense</Label>
            <Input
              id="va-direct"
              type="number"
              min="0"
              step="0.01"
              value={form.directExpense}
              onChange={(e) => set("directExpense")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-selling">Selling price</Label>
            <Input
              id="va-selling"
              type="number"
              min="0"
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => set("sellingPrice")(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="va-status">Start as</Label>
            <Select
              value={form.status}
              onValueChange={(v) => setForm((f) => ({ ...f, status: v as "draft" | "submitted" }))}
            >
              <SelectTrigger id="va-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft — documents being collected</SelectItem>
                <SelectItem value="submitted">Submitted to embassy</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="va-remarks">Remarks</Label>
            <Textarea
              id="va-remarks"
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
              {mutation.isPending ? "Saving…" : "Save application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
