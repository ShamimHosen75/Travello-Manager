import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  NOTIFICATION_EVENTS,
  notificationSettingsQuery,
  saveNotificationSettings,
  type NotificationSettings,
} from "@/lib/notifications";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/settings/notifications")({
  head: () => pageHead("Notifications", "Team alerts for bookings, payments, deadlines and leads."),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const settings = useQuery(notificationSettingsQuery(orgId));
  const [form, setForm] = useState<NotificationSettings | null>(null);

  useEffect(() => {
    if (settings.data && !form) setForm(settings.data);
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (value: NotificationSettings) => saveNotificationSettings(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notification-settings"] });
      toast.success("Notification choices saved");
    },
  });

  return (
    <SettingsLayout
      title="Notifications"
      description="Get a message on the team's phone or inbox when something needs attention."
      meta={<SampleDataBadge />}
    >
      <div className="flex gap-2 rounded-lg border border-brand-orange/40 bg-brand-orange/10 p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-[oklch(0.5_0.16_45)] dark:text-brand-orange" />
        <p>
          WhatsApp alerts are sent through WhatsApp Business. Connect it first on the{" "}
          <Link to="/marketing/whatsapp" className="font-medium underline underline-offset-2">
            WhatsApp page
          </Link>
          . Until then nothing is sent, but your choices here are kept.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Team alerts</CardTitle>
          <CardDescription>Each alert is one short message.</CardDescription>
        </CardHeader>
        <CardContent>
          {!form ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(form);
              }}
            >
              <div className="space-y-2">
                <Label>Send alerts by</Label>
                <RadioGroup
                  value={form.channel}
                  onValueChange={(v) =>
                    setForm({ ...form, channel: v as NotificationSettings["channel"] })
                  }
                  className="flex gap-6"
                  disabled={!canManage}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="whatsapp" /> WhatsApp
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="email" /> Email
                  </label>
                </RadioGroup>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="team-number">Team WhatsApp number</Label>
                  <Input
                    id="team-number"
                    placeholder="+8801XXXXXXXXX"
                    value={form.teamNumber}
                    onChange={(e) => setForm({ ...form, teamNumber: e.target.value })}
                    disabled={!canManage}
                  />
                  <p className="text-xs text-muted-foreground">
                    With country code, e.g. +8801712345678.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="team-email">Team email</Label>
                  <Input
                    id="team-email"
                    type="email"
                    placeholder="ops@youragency.com"
                    value={form.teamEmail}
                    onChange={(e) => setForm({ ...form, teamEmail: e.target.value })}
                    disabled={!canManage}
                  />
                </div>
              </div>
              <Separator />
              <div className="space-y-3">
                <p className="text-sm font-medium">Send an alert when</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {NOTIFICATION_EVENTS.map((ev) => (
                    <label key={ev.id} className="flex items-start gap-2.5 text-sm">
                      <Checkbox
                        checked={form.events[ev.id]}
                        onCheckedChange={(v) =>
                          setForm({ ...form, events: { ...form.events, [ev.id]: v === true } })
                        }
                        disabled={!canManage}
                        className="mt-0.5"
                      />
                      <span>
                        <span className="block font-medium">{ev.label}</span>
                        <span className="block text-xs text-muted-foreground">{ev.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" disabled={!canManage || save.isPending}>
                Save
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </SettingsLayout>
  );
}
