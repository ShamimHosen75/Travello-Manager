import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { ConnectionPanel } from "@/components/settings/connection-panel";
import { SecretField } from "@/components/settings/secret-field";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { StatusBadge } from "@/components/data-table/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  GATEWAYS,
  gatewaySettingsQuery,
  saveGatewaySettings,
  type GatewayConfig,
  type GatewayId,
  type GatewaySettings,
} from "@/lib/payment-gateways";

export const Route = createFileRoute("/_authenticated/settings/payments")({
  head: () =>
    pageHead("Payment gateways", "bKash, Nagad and SSLCommerz for invoice payment links."),
  component: PaymentGatewaysPage,
});

function PaymentGatewaysPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const settings = useQuery(gatewaySettingsQuery(orgId));
  const [form, setForm] = useState<GatewaySettings | null>(null);

  useEffect(() => {
    if (settings.data && !form) setForm(settings.data);
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (value: GatewaySettings) => saveGatewaySettings(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payment-gateways"] });
      toast.success("Gateway settings saved");
    },
  });

  const patch = (id: GatewayId, value: Partial<GatewayConfig>) =>
    setForm((f) => (f ? { ...f, [id]: { ...f[id], ...value } } : f));

  return (
    <SettingsLayout
      title="Payment gateways"
      description="Let clients pay an invoice online with a link. Payments are matched to the invoice and posted to the gateway's financial account."
      meta={<SampleDataBadge />}
    >
      {!form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <Tabs defaultValue="bkash">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            {GATEWAYS.map((g) => (
              <TabsTrigger key={g.id} value={g.id} className="gap-2">
                {g.name}
                {form[g.id].enabled && <span className="size-1.5 rounded-full bg-chart-5" />}
              </TabsTrigger>
            ))}
          </TabsList>
          {GATEWAYS.map((g) => (
            <TabsContent key={g.id} value={g.id} className="mt-4">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{g.name}</CardTitle>
                      <StatusBadge
                        status={form[g.id].enabled ? "connected" : "inactive"}
                        label={form[g.id].enabled ? "On" : "Not connected"}
                      />
                    </div>
                    <CardDescription>{g.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form
                      className="space-y-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        save.mutate(form);
                      }}
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor={`${g.id}-merchant`}>{g.merchantLabel}</Label>
                          <Input
                            id={`${g.id}-merchant`}
                            value={form[g.id].merchantId}
                            onChange={(e) => patch(g.id, { merchantId: e.target.value })}
                            disabled={!canManage}
                          />
                        </div>
                        {g.secrets.map((s) => (
                          <SecretField
                            key={s.id}
                            id={`${g.id}-${s.id}`}
                            label={s.label}
                            hint={s.hint}
                          />
                        ))}
                      </div>
                      <label className="flex items-center gap-3 text-sm">
                        <Switch
                          checked={form[g.id].enabled}
                          onCheckedChange={(v) => patch(g.id, { enabled: v })}
                          disabled={!canManage}
                        />
                        Offer {g.name} on invoice payment links
                      </label>
                      <Button type="submit" disabled={!canManage || save.isPending}>
                        Save
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Keys can&apos;t be saved yet: they will be kept encrypted on the server,
                        never in the browser.
                      </p>
                    </form>
                  </CardContent>
                </Card>
                <ConnectionPanel
                  mode={form[g.id].mode}
                  onModeChange={(mode) => patch(g.id, { mode })}
                  disabled={!canManage}
                  testModeNote={`${g.name} sandbox. Clients see a test checkout and no money moves.`}
                  checkNote="Creates a test payment with the saved keys and cancels it straight away."
                />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </SettingsLayout>
  );
}
