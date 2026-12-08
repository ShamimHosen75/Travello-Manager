import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckSquare, Clock, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  createVisaRequirement,
  updateVisaRequirement,
  visaRequirementsQuery,
  type VisaRequirement,
} from "@/lib/visa-requirements";

export const Route = createFileRoute("/_authenticated/visa/requirements")({
  head: () =>
    pageHead("Visa requirements", "Document checklists, fees and processing times by country."),
  component: VisaRequirementsPage,
});

const blank: Omit<VisaRequirement, "id"> = {
  country: "",
  visa_type: "",
  processing_days: "",
  embassy_fee: 0,
  service_fee: 0,
  validity: "",
  documents: [],
  notes: "",
};

function VisaRequirementsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const canEdit = can(membership, "visa.update");
  const list = useQuery(visaRequirementsQuery(orgId));
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<VisaRequirement | Omit<VisaRequirement, "id"> | null>(
    null,
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (list.data ?? [])
      .filter((r) => !q || `${r.country} ${r.visa_type}`.toLowerCase().includes(q))
      .sort((a, b) => a.country.localeCompare(b.country));
  }, [list.data, query]);

  return (
    <AppShell title="Visa requirements">
      <div className="space-y-6">
        <PageHeader
          title="Visa requirements"
          description="The checklist your visa team works from: documents, fees, processing time and validity for each country you handle."
          meta={<SampleDataBadge />}
          actions={
            canEdit && (
              <Button onClick={() => setEditing({ ...blank })}>
                <Plus />
                Add country
              </Button>
            )
          }
        />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search countries"
            className="pl-8"
          />
        </div>
        {list.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((r) => (
              <Card key={r.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{r.country}</CardTitle>
                      <CardDescription>{r.visa_type}</CardDescription>
                    </div>
                    {canEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Edit ${r.country}`}
                        onClick={() => setEditing(r)}
                      >
                        <Pencil />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-2.5 text-xs">
                    <span>
                      <span className="block text-muted-foreground">Embassy fee</span>
                      <span className="font-medium tabular-nums">
                        {money(r.embassy_fee, currency)}
                      </span>
                    </span>
                    <span>
                      <span className="block text-muted-foreground">Service fee</span>
                      <span className="font-medium tabular-nums">
                        {money(r.service_fee, currency)}
                      </span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5 text-muted-foreground" />
                      {r.processing_days}
                    </span>
                    <span>Valid {r.validity}</span>
                  </div>
                  <ul className="space-y-1">
                    {r.documents.map((d) => (
                      <li key={d} className="flex gap-2">
                        <CheckSquare className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        {d}
                      </li>
                    ))}
                  </ul>
                  {r.notes && <p className="mt-auto text-xs text-muted-foreground">{r.notes}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      {orgId && editing && (
        <RequirementDialog orgId={orgId} value={editing} onClose={() => setEditing(null)} />
      )}
    </AppShell>
  );
}

function RequirementDialog({
  orgId,
  value,
  onClose,
}: {
  orgId: string;
  value: VisaRequirement | Omit<VisaRequirement, "id">;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ ...value, docsText: value.documents.join("\n") });
  const queryClient = useQueryClient();
  const isNew = !("id" in value);

  const save = useMutation({
    mutationFn: () => {
      const { docsText, ...rest } = form;
      const record = {
        ...rest,
        documents: docsText
          .split("\n")
          .map((d) => d.trim())
          .filter(Boolean),
      };
      return "id" in value
        ? updateVisaRequirement(orgId, value.id, record)
        : createVisaRequirement(orgId, record);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["visa-requirements"] });
      toast.success(isNew ? "Country added" : "Requirements saved");
      onClose();
    },
  });

  const text = (key: "country" | "visa_type" | "processing_days" | "validity", label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? "Add a country" : `Edit ${value.country}`}</DialogTitle>
          <DialogDescription>
            Fees are what you charge the client, in your base currency.
          </DialogDescription>
        </DialogHeader>
        <form
          id="visa-req"
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.country.trim()) {
              toast.error("Country is required");
              return;
            }
            save.mutate();
          }}
        >
          {text("country", "Country")}
          {text("visa_type", "Visa type")}
          {text("processing_days", "Processing time")}
          {text("validity", "Validity")}
          <div className="space-y-1.5">
            <Label htmlFor="embassy_fee">Embassy fee</Label>
            <Input
              id="embassy_fee"
              type="number"
              min={0}
              value={form.embassy_fee}
              onChange={(e) => setForm({ ...form, embassy_fee: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="service_fee">Service fee</Label>
            <Input
              id="service_fee"
              type="number"
              min={0}
              value={form.service_fee}
              onChange={(e) => setForm({ ...form, service_fee: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="docs">Documents, one per line</Label>
            <Textarea
              id="docs"
              rows={6}
              value={form.docsText}
              onChange={(e) => setForm({ ...form, docsText: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="visa-req" disabled={save.isPending}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
