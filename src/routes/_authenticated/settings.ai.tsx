import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { ConnectionPanel } from "@/components/settings/connection-panel";
import { SecretField } from "@/components/settings/secret-field";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { aiAssistantQuery, saveAiAssistant, type AiAssistantSettings } from "@/lib/ai-assistant";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/settings/ai")({
  head: () => pageHead("AI assistant", "Draft itineraries and replies to enquiries with AI."),
  component: AiAssistantPage,
});

const FEATURES: {
  key: "draftItineraries" | "replyToWhatsApp" | "summariseLeads";
  label: string;
  hint: string;
}[] = [
  {
    key: "draftItineraries",
    label: "Draft itineraries",
    hint: "Turns a booking or package into a day-by-day itinerary you can edit.",
  },
  {
    key: "summariseLeads",
    label: "Summarise new leads",
    hint: "One line per lead: destination, dates, budget and party size.",
  },
  {
    key: "replyToWhatsApp",
    label: "Answer WhatsApp enquiries",
    hint: "Replies to common questions out of hours and hands over to staff.",
  },
];

function AiAssistantPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const settings = useQuery(aiAssistantQuery(orgId));
  const [form, setForm] = useState<AiAssistantSettings | null>(null);

  useEffect(() => {
    if (settings.data && !form) setForm(settings.data);
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (value: AiAssistantSettings) => saveAiAssistant(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["ai-assistant"] });
      toast.success("AI assistant settings saved");
    },
  });

  return (
    <SettingsLayout
      title="AI assistant"
      description="Lets AI write first drafts for your team. A person always checks before anything reaches a client, except for out-of-hours WhatsApp replies if you switch them on."
      meta={<SampleDataBadge />}
    >
      {!form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">What the assistant does</CardTitle>
              <CardDescription>Uses Claude by Anthropic with your own API key.</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  save.mutate(form);
                }}
              >
                <SecretField
                  id="anthropic-key"
                  label="Anthropic API key"
                  hint="console.anthropic.com › API keys."
                />
                <Separator />
                {FEATURES.map((f) => (
                  <label key={f.key} className="flex items-start gap-3 text-sm">
                    <Switch
                      checked={form[f.key]}
                      onCheckedChange={(v) => setForm({ ...form, [f.key]: v })}
                      disabled={!canManage}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block font-medium">{f.label}</span>
                      <span className="block text-xs text-muted-foreground">{f.hint}</span>
                    </span>
                  </label>
                ))}
                <Separator />
                <div className="space-y-2">
                  <Label>Writing tone</Label>
                  <RadioGroup
                    value={form.tone}
                    onValueChange={(v) =>
                      setForm({ ...form, tone: v as AiAssistantSettings["tone"] })
                    }
                    className="flex gap-6"
                    disabled={!canManage}
                  >
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="friendly" /> Friendly
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="formal" /> Formal
                    </label>
                  </RadioGroup>
                </div>
                <Button type="submit" disabled={!canManage || save.isPending}>
                  Save
                </Button>
              </form>
            </CardContent>
          </Card>
          <ConnectionPanel
            mode={form.mode}
            onModeChange={(mode) => setForm({ ...form, mode })}
            disabled={!canManage}
            testModeNote="Drafts are shown to staff only and WhatsApp replies are never sent."
            checkNote="Sends one short request with the saved key to confirm it works."
          />
        </div>
      )}
    </SettingsLayout>
  );
}
