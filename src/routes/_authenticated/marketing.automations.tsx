import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, Zap } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { integrationsQuery, webhooksQuery } from "@/lib/admin";
import {
  ACTION_LABELS,
  AUTOMATION_EVENTS,
  automationsQuery,
  saveAutomations,
  type AutomationAction,
  type AutomationSettings,
} from "@/lib/automations";
import { notificationSettingsQuery } from "@/lib/notifications";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/marketing/automations")({
  head: () =>
    pageHead("Automations", "Messages that go out by themselves as a booking moves along."),
  component: AutomationsPage,
});

function AutomationsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const settings = useQuery(automationsQuery(orgId));
  const webhooks = useQuery({ ...webhooksQuery(orgId), enabled: !!orgId && canManage });
  const integrations = useQuery(integrationsQuery(orgId));
  const notifications = useQuery(notificationSettingsQuery(orgId));
  const [form, setForm] = useState<AutomationSettings | null>(null);

  useEffect(() => {
    if (settings.data && !form) setForm(settings.data);
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (value: AutomationSettings) => saveAutomations(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["automations"] });
      toast.success("Automations saved");
    },
  });

  const connected = (provider: string) =>
    !!integrations.data?.find((i) => i.provider === provider)?.is_connected;
  const activeWebhooks = (webhooks.data ?? []).filter((w) => w.is_active).length;

  /** Why an action would not run yet, shown on its chip. */
  const blocker = (action: AutomationAction): string | null => {
    if (action === "client_whatsapp")
      return connected("whatsapp") ? null : "WhatsApp not connected";
    if (action === "client_email") return connected("email") ? null : "Email not connected";
    if (action === "team_alert")
      return notifications.data?.teamNumber || notifications.data?.teamEmail
        ? null
        : "No team number";
    return activeWebhooks ? `${activeWebhooks} endpoints` : "0 endpoints";
  };

  return (
    <AppShell title="Automations">
      <div className="space-y-6">
        <PageHeader
          title="Automations"
          description="Messages and events that go out by themselves when a booking, ticket, visa or payment moves along. Nobody needs to press a button."
          meta={<SampleDataBadge />}
        />
        {!form ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Workflows</CardTitle>
                <CardDescription>When this happens, then these run.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y p-0">
                {AUTOMATION_EVENTS.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-2 px-6 py-3 md:flex-row md:items-center"
                  >
                    <span className="flex w-56 shrink-0 items-center gap-2 text-sm font-medium">
                      <Zap className="size-4 text-brand-orange" />
                      {ev.label}
                    </span>
                    <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground md:block" />
                    <div className="flex flex-wrap gap-1.5">
                      {ev.actions.map((a) => {
                        const on = !!form.enabled[ev.id][a];
                        const why = blocker(a);
                        return (
                          <span
                            key={a}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
                              on ? "border-primary/30 bg-primary/5" : "text-muted-foreground",
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                on ? "bg-chart-5" : "bg-muted-foreground/40",
                              )}
                            />
                            <span className="font-medium text-foreground">{ACTION_LABELS[a]}</span>
                            <span>· {on ? (why ?? "On") : "Off"}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
              <Separator />
              <p className="px-6 py-3 text-xs text-muted-foreground">
                Message templates are chosen on the{" "}
                <Link to="/marketing/whatsapp" className="underline">
                  WhatsApp page
                </Link>
                , team alerts on{" "}
                <Link to="/settings/notifications" className="underline">
                  Notifications
                </Link>
                , and webhooks on{" "}
                <Link to="/settings/api" className="underline">
                  API &amp; Webhooks
                </Link>
                .
              </p>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Switch automations on or off</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {(
                  ["client_whatsapp", "client_email", "team_alert", "webhook"] as AutomationAction[]
                ).map((a) => {
                  const events = AUTOMATION_EVENTS.filter((e) => e.actions.includes(a));
                  return (
                    <div key={a} className="space-y-2">
                      <p className="text-sm font-medium">{ACTION_LABELS[a]} when</p>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {events.map((ev) => (
                          <label key={ev.id} className="flex items-center gap-2 text-sm">
                            <Checkbox
                              checked={!!form.enabled[ev.id][a]}
                              disabled={!canManage}
                              onCheckedChange={(v) =>
                                setForm({
                                  ...form,
                                  enabled: {
                                    ...form.enabled,
                                    [ev.id]: { ...form.enabled[ev.id], [a]: v === true },
                                  },
                                })
                              }
                            />
                            {ev.label}
                          </label>
                        ))}
                      </div>
                      <Separator className="mt-3" />
                    </div>
                  );
                })}
                <label className="flex items-start gap-3 text-sm">
                  <Switch
                    checked={form.aiReplies}
                    onCheckedChange={(v) => setForm({ ...form, aiReplies: v })}
                    disabled={!canManage}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block font-medium">
                      Answer client WhatsApp messages with AI out of hours
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Needs the AI assistant set up in{" "}
                      <Link to="/settings/ai" className="underline">
                        Settings
                      </Link>
                      .
                    </span>
                  </span>
                </label>
                <Button onClick={() => save.mutate(form)} disabled={!canManage || save.isPending}>
                  Save automations
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
