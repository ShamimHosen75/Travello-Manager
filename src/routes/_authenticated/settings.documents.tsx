import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  customerDocumentsQuery,
  saveCustomerDocuments,
  type CustomerDocumentSettings,
} from "@/lib/customer-documents";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { orgProfileQuery } from "@/lib/settings";

export const Route = createFileRoute("/_authenticated/settings/documents")({
  head: () =>
    pageHead("Customer documents", "Letterhead, footer and terms on invoices and vouchers."),
  component: CustomerDocumentsPage,
});

const TEXT_FIELDS: {
  key: keyof CustomerDocumentSettings;
  label: string;
  hint: string;
  rows: number;
}[] = [
  {
    key: "letterhead",
    label: "Letterhead line",
    hint: "Under your logo, e.g. licence number or IATA code.",
    rows: 2,
  },
  { key: "footer", label: "Footer text", hint: "Last line of every invoice and voucher.", rows: 2 },
  {
    key: "refundPolicy",
    label: "Refund policy",
    hint: "Printed on ticket invoices and itineraries.",
    rows: 3,
  },
  {
    key: "cancellationPolicy",
    label: "Cancellation policy",
    hint: "Printed on package and hotel vouchers.",
    rows: 3,
  },
  { key: "visaDisclaimer", label: "Visa disclaimer", hint: "Printed on visa invoices.", rows: 3 },
];

function CustomerDocumentsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const settings = useQuery(customerDocumentsQuery(orgId));
  const profile = useQuery(orgProfileQuery(orgId));
  const [form, setForm] = useState<CustomerDocumentSettings | null>(null);

  useEffect(() => {
    if (settings.data && !form) setForm(settings.data);
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (value: CustomerDocumentSettings) => saveCustomerDocuments(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["customer-documents"] });
      toast.success("Document text saved");
    },
  });

  return (
    <SettingsLayout
      title="Customer documents"
      description="What your clients see on invoices, ticket itineraries and booking confirmations."
      meta={<SampleDataBadge />}
    >
      {!form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Text and terms</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  save.mutate(form);
                }}
              >
                {TEXT_FIELDS.map((f) => (
                  <div key={f.key} className="space-y-1.5">
                    <Label htmlFor={f.key}>{f.label}</Label>
                    <Textarea
                      id={f.key}
                      rows={f.rows}
                      value={String(form[f.key])}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      disabled={!canManage}
                    />
                    <p className="text-xs text-muted-foreground">{f.hint}</p>
                  </div>
                ))}
                <label className="flex items-center gap-3 text-sm">
                  <Switch
                    checked={form.showBankDetails}
                    onCheckedChange={(v) => setForm({ ...form, showBankDetails: v })}
                    disabled={!canManage}
                  />
                  Show bank and mobile banking details on invoices
                </label>
                <Button type="submit" disabled={!canManage || save.isPending}>
                  Save
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="self-start">
            <CardHeader>
              <CardTitle className="text-base">Preview</CardTitle>
              <CardDescription>Invoice header and footer.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 rounded-lg border bg-white p-4 text-xs text-[oklch(0.2_0.05_265)] shadow-sm">
                <div className="border-b pb-2">
                  <p className="text-sm font-semibold">
                    {profile.data?.legal_name || profile.data?.name}
                  </p>
                  {form.letterhead && <p className="text-[11px] opacity-70">{form.letterhead}</p>}
                  <p className="text-[11px] opacity-70">
                    {[profile.data?.phone, profile.data?.email].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="h-2 w-2/3 rounded bg-black/10" />
                  <div className="h-2 w-1/2 rounded bg-black/10" />
                  <div className="h-2 w-3/5 rounded bg-black/10" />
                </div>
                <p className="border-t pt-2 text-[11px] opacity-80">{form.refundPolicy}</p>
                <p className="text-center text-[11px] font-medium">{form.footer}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </SettingsLayout>
  );
}
